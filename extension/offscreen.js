const audio = document.getElementById('audioPlayer');

// Handle messages from popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target !== 'offscreen') return;

  switch (msg.type) {
    case 'PLAY':
      audio.play().catch((e) => console.error('Play failed:', e));
      break;
    case 'PAUSE':
      audio.pause();
      break;
    case 'TOGGLE':
      if (audio.paused) audio.play();
      else audio.pause();
      break;
    case 'SEEK':
      audio.currentTime += msg.seconds;
      break;
    case 'SET_TIME':
      audio.currentTime = msg.time;
      break;
    case 'SET_SOURCE':
      // Only change if different to avoid reloading
      if (!audio.src.endsWith(msg.fileName)) {
        audio.src = `audio/${msg.fileName}`;
        if (msg.autoPlay) {
          audio.play();
        }
      }
      break;
    case 'SET_SPEED':
      audio.playbackRate = msg.speed;
      break;
    case 'GET_STATUS':
      sendStatus();
      break;
  }
});

// Broadcast status updates
function sendStatus() {
  chrome.runtime.sendMessage({
    type: 'STATUS_UPDATE',
    status: {
      isPlaying: !audio.paused,
      currentTime: audio.currentTime,
      duration: audio.duration || 0,
      src: audio.src,
      playbackRate: audio.playbackRate,
    },
  });
}

// Audio Event Listeners
audio.addEventListener('play', sendStatus);
audio.addEventListener('pause', sendStatus);
audio.addEventListener('timeupdate', () => {
  // Only send updates periodically or save to storage to avoid message spam if needed
  // But for a smooth progress bar in popup, we need frequent updates when popup is open.
  // However, sending messages blindly when no popup is open is wasteful.
  // Optimization: Save to storage always (for persistence), send message only if needed.
  // For simplicity now: Send message. Runtime ignores if no listeners? No, runtime.sendMessage broadcasts.
  sendStatus();

  // Also save progress to storage for persistence across restarts
  if (audio.src) {
    const fileName = audio.src.split('/').pop(); // Extract filename
    // Need to decode URI component in case of spaces
    const decodedName = decodeURIComponent(fileName);
    const progressKey = `english_player_progress_${decodedName}`;
    localStorage.setItem(progressKey, audio.currentTime);

    // Also save current file
    localStorage.setItem('english_player_current_file', decodedName);
  }
});

audio.addEventListener('loadedmetadata', sendStatus);
audio.addEventListener('ended', () => {
  audio.currentTime = 0;
  audio.pause();
  sendStatus();
});

// Initial Restore from Storage (when offscreen loads)
function init() {
  const savedFile =
    localStorage.getItem('english_player_current_file') ||
    'How To Learn So Fast It’s Almost Unfair.mp3';
  audio.src = `audio/${savedFile}`;

  const progressKey = `english_player_progress_${savedFile}`;
  const savedTime = localStorage.getItem(progressKey);
  if (savedTime) {
    audio.currentTime = parseFloat(savedTime);
  }
}

init();
