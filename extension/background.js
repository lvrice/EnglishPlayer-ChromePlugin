let creating; // A global promise to avoid concurrency issues

async function setupOffscreenDocument(path) {
  // Check all windows controlled by the service worker to see if one 
  // of them is the offscreen document with the given path
  const offscreenUrl = chrome.runtime.getURL(path);
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [offscreenUrl]
  });

  if (existingContexts.length > 0) {
    return;
  }

  // create offscreen document
  if (creating) {
    await creating;
  } else {
    creating = chrome.offscreen.createDocument({
      url: path,
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Playback audio in background',
    });
    await creating;
    creating = null;
  }
}

// Ensure the offscreen document exists when the extension is installed/started
chrome.runtime.onInstalled.addListener(async () => {
  await setupOffscreenDocument('offscreen.html');
});

// Also ensure it exists when we receive a message (just in case)
chrome.runtime.onMessage.addListener(async (msg, sender, sendResponse) => {
  if (msg.target === 'offscreen') {
      await setupOffscreenDocument('offscreen.html');
  }
});
