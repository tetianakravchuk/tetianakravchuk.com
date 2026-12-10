// Native playback stays usable without this enhancement.
const galleryVideos = [...document.querySelectorAll('video[data-gallery-video]')];
for (const video of galleryVideos) {
  video.addEventListener('play', () => {
    for (const other of galleryVideos) {
      if (other !== video && !other.paused) other.pause();
    }
  });
}
