document.addEventListener('DOMContentLoaded', () => {
  const playPauseBtn = document.getElementById('playPauseBtn');
  const playIcon = document.getElementById('playIcon');
  const pauseIcon = document.getElementById('pauseIcon');
  const audioSelect = document.getElementById('audioSelect');
  const seekBackBtn = document.getElementById('seekBackBtn');
  const seekFwdBtn = document.getElementById('seekFwdBtn');
  const speedSelect = document.getElementById('speedSelect');
  const progressBar = document.getElementById('progressBar');
  const currentTimeSpan = document.getElementById('currentTime');
  const durationSpan = document.getElementById('duration');

  let audioFiles = [];

  function loadAudioFiles() {
    return new Promise((resolve) => {
      if (!chrome?.runtime?.getPackageDirectoryEntry) {
        resolve([]);
        return;
      }
      chrome.runtime.getPackageDirectoryEntry((root) => {
        root.getDirectory(
          'audio',
          {},
          (audioDir) => {
            const reader = audioDir.createReader();
            const allEntries = [];
            const readBatch = () => {
              reader.readEntries(
                (entries) => {
                  if (entries.length === 0) {
                    const mp3Entries = allEntries.filter(
                      (e) => e.isFile && /\.mp3$/i.test(e.name)
                    );
                    Promise.all(
                      mp3Entries.map(
                        (entry) =>
                          new Promise((res) => {
                            entry.file(
                              (file) =>
                                res({
                                  name: entry.name,
                                  lastModified: file.lastModified || 0,
                                }),
                              () => res({ name: entry.name, lastModified: 0 })
                            );
                          })
                      )
                    ).then((infos) => {
                      infos.sort((a, b) => b.lastModified - a.lastModified);
                      resolve(infos.map((i) => i.name));
                    });
                  } else {
                    allEntries.push(...entries);
                    readBatch();
                  }
                },
                () => resolve([])
              );
            };
            readBatch();
          },
          () => resolve([])
        );
      });
    });
  }

  function populateSelect(files) {
    audioSelect.innerHTML = '';
    files.forEach((fileName) => {
      const option = document.createElement('option');
      option.value = fileName;
      option.textContent = fileName;
      audioSelect.appendChild(option);
    });
  }

  loadAudioFiles().then((files) => {
    audioFiles = files;
    populateSelect(audioFiles);
    sendToAudio({ type: 'GET_STATUS' });
  });

  // --- Messaging Helper ---
  function sendToAudio(message) {
    chrome.runtime.sendMessage({ target: 'offscreen', ...message });
  }

  // --- UI Updates ---
  function updateUI(status) {
    if (!status) return;

    // Play/Pause Icon
    if (status.isPlaying) {
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'block';
    } else {
      playIcon.style.display = 'block';
      pauseIcon.style.display = 'none';
    }

    // Progress Bar & Time
    if (status.duration) {
      progressBar.max = status.duration;
      durationSpan.textContent = formatTime(status.duration);
    }

    // Only update progress value if user is NOT dragging (implied, hard to detect perfectly without extra state)
    // For now, simple update
    progressBar.value = status.currentTime;
    currentTimeSpan.textContent = formatTime(status.currentTime);

    // Select Box Sync (if changed externally or on init)
    if (status.src) {
      const fileName = decodeURIComponent(status.src.split('/').pop());
      if (audioSelect.value !== fileName && audioFiles.includes(fileName)) {
        audioSelect.value = fileName;
      }
    }

    // Speed Sync
    if (status.playbackRate) {
      speedSelect.value = status.playbackRate;
    }
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  // --- Listeners ---

  // Listen for status updates from offscreen
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'STATUS_UPDATE') {
      updateUI(msg.status);
    }
  });

  // Controls
  playPauseBtn.addEventListener('click', () => {
    sendToAudio({ type: 'TOGGLE' });
  });

  seekBackBtn.addEventListener('click', () => {
    sendToAudio({ type: 'SEEK', seconds: -3 });
  });

  seekFwdBtn.addEventListener('click', () => {
    sendToAudio({ type: 'SEEK', seconds: 3 });
  });

  speedSelect.addEventListener('change', (e) => {
    sendToAudio({ type: 'SET_SPEED', speed: parseFloat(e.target.value) });
  });

  audioSelect.addEventListener('change', (e) => {
    sendToAudio({
      type: 'SET_SOURCE',
      fileName: e.target.value,
      autoPlay: true,
    });
  });

  // Progress Bar
  progressBar.addEventListener('input', (e) => {
    // Real-time scrubbing (optional: wait for change event for performance)
    // Here we assume 'input' is fine, but maybe 'change' is better to avoid stuttering audio
  });

  progressBar.addEventListener('change', (e) => {
    sendToAudio({ type: 'SET_TIME', time: parseFloat(e.target.value) });
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      sendToAudio({ type: 'TOGGLE' });
    }

    if ((event.metaKey || event.ctrlKey) && event.code === 'ArrowLeft') {
      event.preventDefault();
      sendToAudio({ type: 'SEEK', seconds: -3 });
    }
    if ((event.metaKey || event.ctrlKey) && event.code === 'ArrowRight') {
      event.preventDefault();
      sendToAudio({ type: 'SEEK', seconds: 3 });
    }
  });
});
