
import { useState, useEffect } from 'react';
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  AudioModule
} from 'expo-audio';

export default function usePlayback() {
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [playingUri, setPlayingUri] = useState(null);
  useEffect(() => {
    console.log("Audio player status:", {
        playing: playerStatus.playing,
        isLoaded: playerStatus.isLoaded,
        isBuffering: playerStatus.isBuffering,
        didJustFinish: playerStatus.didJustFinish,
        currentTime: playerStatus.currentTime,
        duration: playerStatus.duration
    });
}, [
    playerStatus.playing,
    playerStatus.isLoaded,
    playerStatus.isBuffering,
    playerStatus.didJustFinish
]);

  async function playRecording(
    audioUri, 
    senderName = null, 
    groupName = null,
    autoplay = false) {
    if (!audioUri) return;

    try {
      if (!autoplay) {
      await AudioModule.setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix'
      });
    }

      // Same audio is currently playing: pause it
      if (playerStatus.playing && playingUri === audioUri) {
        if (!autoplay) {

          player.pause();
        }
        return;
      }

      // Same audio is paused: resume it
      if (playingUri === audioUri) {
        // If it reached the end, restart
        if (playerStatus.didJustFinish ||
            playerStatus.currentTime >= playerStatus.duration &&
            playerStatus.duration > 0) {
          await player.seekTo(0);
        }

        player.play();
        return;
      }

      // Different audio: replace the source
      player.pause();
      player.replace({ uri: audioUri });
      setPlayingUri(audioUri);
      player.play();

      player.setActiveForLockScreen(true, {
        title: senderName
        ? `Voice memo from ${senderName}`
        : 'Voice memo',
        artist: groupName
        ? `TinCan - ${groupName}`
        : 'TinCan'
      });

    } catch (error) {
      console.error('Error playing recording:', error);
    }
  }

  function stopPlayback() {
    try{
      player.pause();
      player.clearLockScreenControls();
    } catch (error) {
      console.warn("unable to pause audio player:", error);
    } finally {

      setPlayingUri(null);
    }
  }

  return {
    playRecording,
    stopPlayback,
    isPlaying: playerStatus.playing,
    playingUri,
    didJustFinish: playerStatus.didJustFinish
  };
}
