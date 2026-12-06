import { useAudioRecorder, AudioModule, RecordingPresets, useAudioPlayer, useAudioRecorderState } from 'expo-audio';
import { useState, useEffect, useRef } from 'react';

export const MAX_RECORDING_SECONDS = 300;

export default function useRecording() {
    const [recordingUri, setRecordingUri] = useState(null);
    const [recordingState, setRecordingState] = useState('idle');
    const [duration, setDuration] = useState(0);
    const lastDuration = useRef(0);

    const recorder = useAudioRecorder({
         ...RecordingPresets.HIGH_QUALITY,
        directory: 'document',
      },
      (status) => {
        if (status.hasError) {
            console.error(status.error);
            return;
        }
        if (status.isFinished && status.url) {
            setDuration(Math.round(lastDuration.current / 1000));
            setRecordingUri(status.url);
            setRecordingState('stopped');
        }
      }
    );

  const recorderStatus = useAudioRecorderState(recorder, 100);

  useEffect(() => {
    if (recorderStatus.isRecording) {
        lastDuration.current = recorderStatus.durationMillis;
    }
  }, [recorderStatus.durationMillis, recorderStatus.isRecording]);

  async function startRecording() {
    try{ 
        const permission = await AudioModule.requestRecordingPermissionsAsync();

        if (!permission.granted) {
            console.log('Microphone permission denied');
            return;
        }

        await AudioModule.setAudioModeAsync({ 
            allowsRecording: true, 
            playsInSilentMode: true,
            allowsBackgroundRecording: true,
            shouldPlayInBackground: true
        });

        setRecordingUri(null);
        setDuration(0);
        lastDuration.current = 0;
        
        await recorder.prepareToRecordAsync();
        recorder.record({
            forDuration: MAX_RECORDING_SECONDS
        });

        setRecordingState('recording');

    } catch (error) {
        console.error('Error starting recording:', error);
    }
  }

  async function pauseRecording() {
        try {
            await recorder.pause();
            setRecordingState('paused');
        } catch (error) {
            console.error('Error pausing recording:', error);
        }
    }

    async function resumeRecording() {
        try {
            const remainingSeconds = 
                MAX_RECORDING_SECONDS - recorder.currentTime;

            if (remainingSeconds <= 0) {
                await stopRecording();
            }

            recorder.record({
                forDuration: remainingSeconds
        });
            setRecordingState('recording');
        } catch (error) {
            console.error('Error resuming recording:', error);
        }
    }

    async function stopRecording() {
        try{
            const finalDuration = Math.round(recorder.currentTime);
            await recorder.stop();

            const uri = recorder.uri;

            if (!uri) {
                console.log("no URI available");
                return;
            }

        setDuration(finalDuration);
        setRecordingUri(uri);
        setRecordingState('stopped');

        } catch (error) {
            console.error("error stopping record: ", error)
        }
    
    // player.replace({ uri: src });
  }

   function resetRecording() {
    setRecordingUri(null);
    setDuration(0);
    setRecordingState('idle');
  }

  return {
    recordingUri,
    recordingState,
    duration,
    durationMillis: recorderStatus.durationMillis,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    resetRecording
  };
}