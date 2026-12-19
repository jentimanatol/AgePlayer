// Local-only age player. No uploads, server, disk export, or saved preferences.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let video = $('video');
  const movie = $('movie'), pass = $('password'), fileInput = $('file');
  let selected = null, generation = 0, job = null, mediaURL = null, idle = 0, hideDrop, loadTimer;
  const screen = () => document.body.dataset.screen;
  const local = location.protocol === 'file:';
  const localNotice = 'Download this player, then open the saved HTML file in Edge or Chrome on your computer.';
  const failures = {
    password:'Incorrect password. Check the spelling, spaces and Caps Lock, then try again.',
    format:'This file has an invalid age header. Choose the original encrypted video.',
    recipient:'This video was encrypted for a recipient. You need the matching private key. Ask the sender for a password-encrypted copy.',
    damaged:'The file could not be verified. It may be damaged or incomplete. Get a fresh copy and try again.',
    empty:'There is no video data in this file.',
    memory:'The browser could not allocate enough memory for this file. Close other tabs and try again.',
    access:'The file cannot be read. Check that it is still available on this computer.',
    codec:'The password worked, but this browser cannot play the video. Try another browser or an MP4 with H.264 video and AAC audio.',
    worker:'Unable to start decryption. Open the downloaded player in a current version of Edge or Chrome.',
    space:'The browser could not prepare this video. Check available storage and try again.'
  };

  function show(msg = '') {
    $('notice').textContent = msg;
    $('notice').hidden = !msg;
  }
  function view(mode) {
    document.body.dataset.screen = mode;
    $('cover').hidden = mode === 'movie';
    movie.hidden = mode !== 'movie';
    $('openPanel').hidden = mode !== 'open';
    $('lockedPanel').hidden = mode === 'open' || mode === 'movie';
    $('unlockFields').hidden = mode !== 'locked';
    $('working').hidden = mode !== 'working';
    $('openOther').hidden = mode !== 'movie';
    $('back').hidden = mode === 'working';
    pass.disabled = mode !== 'locked';
    $('unlock').disabled = !pass.value.length || pass.disabled;
  }
  function button(id, name, label, hotkey = '') {
    $(id).querySelector('use').setAttribute('href', '#i-' + name);
    $(id).setAttribute('aria-label', label);
    $(id).title = label + hotkey;
  }
  function mask(hide) {
    pass.type = hide ? 'password' : 'text';
    button('reveal', hide ? 'show':'hide', hide ? 'Show password':'Hide password');
  }
  function clearSecret() {
    pass.value = '';
    mask(true);
    $('caps').hidden = true;
    $('unlock').disabled = true;
  }
  function stopJob() {
    if (job) { job.terminate(); job = null; }
  }
  function release() {
    generation++;
    stopJob();
    clearSecret();
    clearTimeout(idle);
    clearTimeout(loadTimer);
    if (document.fullscreenElement === movie) document.exitFullscreen().catch(()=>{});
    if (mediaURL) {
      // Dispose of the element as well. In some browsers currentSrc can
      // keep the last (revoked) URL even after removeAttribute and load.
      const old = video;
      for (const event of ['volumechange','timeupdate','durationchange','play','pause',
                            'loadedmetadata','ended','error','click','dblclick']) old['on'+event] = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(mediaURL);
      mediaURL = null;
      video = old.cloneNode(false);
      old.replaceWith(video);
      video.volume = old.volume;
      video.muted = old.muted;
      bindVideo();
      $('seek').value = 0;
      $('seek').max = 1;
      $('seek').style.setProperty('--pos','0%');
      $('seek').removeAttribute('aria-valuetext');
      $('duration').textContent = $('elapsed').textContent = '0:00';
    }
    $('nowPlaying').textContent = '';
    movie.classList.remove('sleep');
  }
  function reset(message='', focus=true) {
    release();
    selected = null;
    fileInput.value = '';
    $('filename').textContent = $('filename').title = $('size').textContent = '';
    view('open');
    show(message);
    if (focus) $('choose').focus({preventScroll:true});
  }
  function lock(message='', focus=true) {
    if (!selected) return reset(message,focus);
    release();
    view('locked');
    show(message);
    if (focus && !$('info').open) pass.focus({preventScroll:true});
  }
  function prettySize(bytes) {
    const group = Math.min(4,Math.floor(Math.log2(Math.max(bytes,1))/10));
    return (bytes / (1024**group)).toFixed(group > 1 ? 1 : 0) + ' ' + ['B','KB','MB','GB','TB'][group];
  }
  const BEGIN = '-----BEGIN AGE ENCRYPTED FILE-----';
  // The short public header is used to choose the right prompt. Only the
  // age library in the worker decides whether the password and file are valid.
  async function choose(file) {
    if (!local) return reset(localNotice);
    if (!file) return;
    reset('',false);
    const ticket = generation;
    if (file.size === 0) return reset(failures.empty);
    let prefix;
    try { prefix = await file.slice(0,4096).text(); }
    catch { if (ticket===generation) reset(failures.access); return; }
    if (ticket!==generation) return;
    const armored = prefix.trimStart().startsWith(BEGIN);
    if (armored) {
      try {
        const firstLines = prefix.trimStart().split(/\r?\n/).slice(1,5).join('');
        prefix = atob(firstLines);
      } catch { return reset(failures.format); }
    }
    if (!prefix.startsWith('age-encryption.org/v1\n-> ')) {
      return reset('Choose an encrypted age file, such as a video ending in .mp4.age.');
    }
    if (!prefix.startsWith('age-encryption.org/v1\n-> scrypt ')) return reset(failures.recipient);
    if (!/^age-encryption\.org\/v1\n-> scrypt [A-Za-z0-9+/]{22} [1-9][0-9]*\n[A-Za-z0-9+/]{43}\n--- [A-Za-z0-9+/]{43}\n/.test(prefix)) {
      return reset(failures.format);
    }
    const suffix = file.name.toLowerCase().replace(/\.(age|asc)$/,'').replace(/\.age$/,'').split('.').pop();
    const mime = ({webm:'video/webm',ogv:'video/ogg',mov:'video/quicktime',mkv:'video/x-matroska'})[suffix] || 'video/mp4';
    selected = {file,armored,mime};
    $('filename').textContent = $('filename').title = file.name;
    $('size').textContent = prettySize(file.size);
    lock();
  }
  function pick() {
    if (!local) return show(localNotice);
    if (screen()==='movie' || screen()==='working') lock('',false);
    fileInput.value = '';
    fileInput.click();
  }
  function unlock() {
    if (!local || !selected || screen()!=='locked' || !pass.value.length || job) return;
    view('working');
    show();
    $('phase').textContent = 'Checking password…';
    $('progress').removeAttribute('value');
    $('percent').textContent = '';
    $('cancel').focus({preventScroll:true});
    const ticket = generation;
    try {
      const code = atob($('workerCode').textContent);
      const url = URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      try { job = new Worker(url); } finally { URL.revokeObjectURL(url); }
      job.onerror = event => {
        event.preventDefault();
        if (ticket===generation) lock(failures.worker);
      };
      job.onmessageerror = () => { if (ticket===generation) lock(failures.space); };
      job.onmessage = ({data}) => {
        if (ticket!==generation || !job) return;
        if (data.kind==='checking') {
          $('phase').textContent = 'Decrypting and verifying…';
          $('progress').value = data.percent;
          $('percent').textContent = data.percent + '%';
        } else if (data.kind==='ready') {
          stopJob();
          try { openMovie(data.blob); } catch { lock(failures.space); }
        } else {
          lock(failures[data.code] || failures.damaged);
        }
      };
      job.postMessage({...selected,password:pass.value});
    } catch { lock(failures.worker); }
    finally { clearSecret(); }
  }

  function openMovie(blob) {
    mediaURL = URL.createObjectURL(blob);
    $('nowPlaying').textContent = selected.file.name;
    $('speed').value = '1';
    video.playbackRate = 1;
    $('seek').value = '0';
    $('duration').textContent = '0:00';
    updateTime();
    view('movie');
    movie.focus({preventScroll:true});
    $('resume').hidden = false;
    video.src = mediaURL;
    loadTimer = setTimeout(() => {
      if (mediaURL && !video.videoWidth && !video.paused) lock(failures.codec);
    },25000);
    play();
  }
  function play() {
    if (!mediaURL) return;
    const ticket = generation;
    video.play().catch(e=>{
      if (generation !== ticket) return;
      if (e.name === 'NotAllowedError' || e.name === 'AbortError') syncPlay();
      else lock(failures.codec);
    });
  }
  function syncPlay() {
    const paused = video.paused;
    button('play',paused?'play':'pause',paused?'Play':'Pause',' (Space)');
    $('resume').hidden = !paused;
    wake();
  }
  function togglePlay() { if (video.paused) play(); else video.pause(); }
  function wake() {
    movie.classList.remove('sleep');
    clearTimeout(idle);
    if (!video.paused && mediaURL) idle = setTimeout(()=>{
      if (!movie.matches(':focus-within') || !document.activeElement.matches(':focus-visible') || document.activeElement===movie) {
        if (movie.contains(document.activeElement) && document.activeElement!==movie) movie.focus({preventScroll:true});
        movie.classList.add('sleep');
      }
    },2900);
  }
  function time(s) {
    s = Number.isFinite(s) ? Math.max(0,Math.floor(s)) : 0;
    const f = n=>String(n).padStart(2,'0');
    return (s>=3600 ? Math.floor(s/3600)+':'+f(Math.floor(s/60)%60) : Math.floor(s/60))+':'+f(s%60);
  }
  function updateTime() {
    const d = video.duration, t=video.currentTime;
    $('elapsed').textContent = time(t);
    if (!Number.isFinite(d) || !d) return;
    $('duration').textContent = time(d);
    $('seek').max = String(d);
    $('seek').value = String(t);
    $('seek').style.setProperty('--pos', (100*t/d)+'%');
    $('seek').setAttribute('aria-valuetext',time(t)+' of '+time(d));
  }
  function move(n) {
    if (Number.isFinite(video.duration)) video.currentTime = Math.min(video.duration,Math.max(0,video.currentTime+n));
    wake();
  }
  function sound() {
    const level = video.muted ? 0 : video.volume;
    button('mute',level?'audio':'mute',level?'Mute':'Unmute',' (M)');
    $('vol').value = String(level);
    $('vol').setAttribute('aria-valuetext',Math.round(level*100)+'%');
    $('vol').style.setProperty('--pos',level*100+'%');
  }
  function volume(v) {
    video.muted = false;
    video.volume = Math.min(1,Math.max(0,v));
    sound();
    wake();
  }
  function mute() {
    if (!video.volume) volume(.5);
    else video.muted = !video.muted;
    wake();
  }
  function full() {
    if (!mediaURL) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    else if (movie.requestFullscreen) movie.requestFullscreen().catch(()=>{});
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  }
  function dialog(keys) {
    if (mediaURL) video.pause();
    $('guide').hidden = keys;
    $('keyList').hidden = !keys;
    $('infoTitle').textContent = keys?'Keyboard shortcuts':'Player help';
    $('info').showModal();
    $('info').scrollTop = 0;
  }

  $('choose').onclick = $('openOther').onclick = pick;
  fileInput.onchange = () => { const file = fileInput.files[0]; fileInput.value=''; choose(file); };
  $('back').onclick = () => reset();
  $('cancel').onclick = $('lock').onclick = () => lock();
  $('reveal').onclick = () => { mask(pass.type==='text'); pass.focus(); };
  pass.oninput = () => { $('unlock').disabled = !pass.value.length; show(); };
  pass.onkeydown = e => {
    if (e.key==='Enter' && !e.isComposing) { e.preventDefault(); unlock(); }
  };
  pass.onkeyup = e => { $('caps').hidden = !e.getModifierState('CapsLock'); };
  pass.onblur = () => { $('caps').hidden = true; };
  $('unlock').onclick = unlock;
  $('play').onclick = $('resume').onclick = togglePlay;
  $('seek').oninput = () => { if (video.readyState) video.currentTime = Number($('seek').value); updateTime(); wake(); };
  $('vol').oninput = () => volume(Number($('vol').value));
  $('mute').onclick = mute;
  $('speed').onchange = () => { video.playbackRate = Number($('speed').value); movie.focus(); wake(); };
  $('full').onclick = full;
  document.onfullscreenchange = () => {
    const on=!!document.fullscreenElement;
    button('full',on?'shrink':'expand',on?'Exit full screen':'Full screen',' (F)');
    wake();
  };
  function bindVideo() {
    video.onvolumechange = sound;
    video.ontimeupdate = video.ondurationchange = updateTime;
    video.onplay = video.onpause = syncPlay;
    video.onloadedmetadata = () => {
      if (!mediaURL || video.currentSrc !== mediaURL) return;
      clearTimeout(loadTimer);
      if (!video.videoWidth && !video.videoHeight) lock(failures.codec);
      else updateTime();
    };
    video.onended = () => { if (mediaURL && video.ended) lock(); };
    video.onerror = () => { if (mediaURL && video.error) lock(failures.codec); };
    video.onclick = () => { movie.focus({preventScroll:true}); togglePlay(); };
    video.ondblclick = full;
  }
  bindVideo();
  movie.onpointermove = movie.onpointerdown = movie.onfocusin = wake;
  movie.oncontextmenu = e => e.preventDefault();
  $('helpBtn').onclick = () => dialog(false);
  $('shortcuts').onclick = () => dialog(true);
  $('dismiss').onclick = () => $('info').close();
  $('info').onclick = e => {
    const r = $('info').getBoundingClientRect();
    if (e.target===$('info') && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) $('info').close();
  };

  document.addEventListener('keydown',e=>{
    if ($('info').open || e.isComposing || e.altKey || e.defaultPrevented) return;
    const k=e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k==='o') { e.preventDefault(); pick(); }
      return;
    }
    if (k==='escape') {
      if (document.fullscreenElement) return;
      if (screen()==='working' || screen()==='movie') lock();
      else if (screen()==='locked') reset();
      return;
    }
    if (!mediaURL || screen()!=='movie') return;
    if (e.target.tagName==='SELECT' && k!=='l') return;
    if (e.target.type==='range' && k.startsWith('arrow')) return;
    if (k===' ' && e.target.tagName==='BUTTON' && e.target.matches(':focus-visible')) return;
    switch (k) {
      case ' ':case 'k': if (!e.repeat) togglePlay(); break;
      case 'l': lock(); break;
      case 'arrowright': move(10); break;
      case 'arrowleft': move(-10); break;
      case 'arrowup': volume((video.muted ? 0:video.volume)+.05); break;
      case 'arrowdown': volume((video.muted ? 0:video.volume)-.05); break;
      case 'm': if (!e.repeat) mute(); break;
      case 'f': if (!e.repeat) full(); break;
      default: return;
    }
    e.preventDefault();
    if (mediaURL) wake();
  });
  document.ondragover = e => {
    e.preventDefault();
    if (!local || $('info').open || !e.dataTransfer.types.includes('Files')) return;
    e.dataTransfer.dropEffect='copy';
    $('drag').hidden = false;
    clearTimeout(hideDrop);
    hideDrop = setTimeout(()=>$('drag').hidden=true,400);
  };
  document.ondrop = e => {
    e.preventDefault();
    $('drag').hidden = true;
    if ($('info').open) return;
    if (e.dataTransfer.files.length!==1) return reset('Drop one encrypted video at a time.');
    choose(e.dataTransfer.files[0]);
  };
  window.addEventListener('pagehide',()=>reset('',false));
  window.addEventListener('pageshow',()=>{ if (screen()==='open') clearSecret(); });
  reset(local?'':localNotice,false);
  if (!window.Worker || !window.TransformStream || !window.ReadableStream) show(failures.worker);
})();
