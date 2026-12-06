import { StyleSheet, Text, View, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';

import usePlayback from '../components/usePlayback';
import useRecording, {MAX_RECORDING_SECONDS} from '../components/useRecording';
import { writeMessage } from '../services/messageService';
import { SafeAreaView } from 'react-native-safe-area-context';
import Octicons from '@expo/vector-icons/Octicons';

export default function RecordMemoScreen({ navigation, route }){
    const { groupID, groupName, groupMembers } = route.params;
    const { recordingUri, recordingState, duration, durationMillis, startRecording,
        pauseRecording, resumeRecording, stopRecording, resetRecording } = useRecording();
    const elapsedSeconds = Math.min(
        Math.floor(durationMillis / 1000), MAX_RECORDING_SECONDS
    );
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;

    const formattedTime = `${minutes}:${String(seconds).padStart(2, '0')}`;
    const remainingSeconds = MAX_RECORDING_SECONDS - elapsedSeconds;
    const approachingLimit = remainingSeconds <= 30;
    const progress = elapsedSeconds / MAX_RECORDING_SECONDS;

    const { playRecording, stopPlayback, playingMessageID, isPlaying } = usePlayback();
    const [isSending, setIsSending] = useState(false);

    async function sendMessage() {
        if (isSending || !recordingUri) return;

        setIsSending(true);

        try {
            stopPlayback();

            await writeMessage(recordingUri, groupID, duration);
            resetRecording();
            navigation.goBack();

        } catch (error) {
            console.error('Error sending message:', error);
        } finally {
            setIsSending(false);
        }
    }

    function deleteRecording() {
        stopPlayback();
        resetRecording();
    }

    
    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#f16f6f', '#c40808']}
                style={styles.background}
            
            />

        <SafeAreaView style={styles.safeArea}>
            {recordingState === 'idle' && (
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Octicons
                        name="arrow-left"
                        size={32}
                        color="#743f43"
                    />
                </TouchableOpacity>
            )}
             {recordingState !== 'stopped' && (
           <>
                <Text style={styles.title}>Record a pod for:</Text>
                <Text style={styles.subtitle}>{groupName}</Text>
            </>
        )}
            
        {/* // screen when state is idle */}
            {recordingState === 'idle' && (

                <TouchableOpacity onPress={(startRecording)}
                    style={styles.recordBtn}
                >
                <Image 
                    source={require('../icons/micBtn.png')}
                    style={styles.image}
                    resizeMode="contain"
                    />
            </TouchableOpacity>
            )}

        {/* screen when state is recording  */}
       {recordingState === 'recording' && (
        <View style={styles.recordingControls}>
            
            <View style={styles.btnRow}>

                <TouchableOpacity onPress={stopRecording}>
                    <Image
                        source={require('../icons/stopBtn.png')}
                        style={styles.stopImage}
                        resizeMode="contain"
                    />
                </TouchableOpacity>
            </View>
            <View style={styles.timerContainer}>
                <Text style={[
                        styles.timer,
                        approachingLimit && { color: 'white' }
                    ]}>
                        {formattedTime} / 5:00
                </Text>
                
                <View style={styles.progressBar}>
                    <View style={[
                        styles.progressFill,
                        {width: `${progress * 100}%`}
                    ]} />
                </View>

                {approachingLimit && (
                    <Text style={styles.warningText}>
                        {remainingSeconds} seconds remaining
                    </Text>
                )}

            </View>

        </View>
    )} 
        {/* Screen when state is paused */}
        {recordingState === 'paused' && (
            <View> 
                <Text style={styles.timer}>{Math.floor(durationMillis / 1000)}s</Text>

                <View style={styles.btnRow}>
                    <TouchableOpacity onPress={resumeRecording}>
                        <Text>Resume</Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={stopRecording}>
                        <Text>
                            stop
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        )}

        {/* screen when state is stopped */}
        {recordingState === 'stopped' && (
        <View style={styles.confirmationScreen}>
            <Text style={styles.confirmationTitle}>Recording complete!</Text>

                <TouchableOpacity
                    style={styles.playButton}
                    onPress={() => playRecording(recordingUri)}
                >
                    {isPlaying ? (
                        <View style={styles.pauseSymbol} />    
                    ) : (
                        <View style={styles.playTriangle} />
                    )}
                </TouchableOpacity>
            
                <View style={styles.confirmationButtons}> 
                    <TouchableOpacity style={styles.deleteButton}
                        onPress={deleteRecording}
                        disabled={isSending}>
                        <Text style={styles.confirmationButtonText}>
                            Delete
                        </Text>
                    </TouchableOpacity>

                  <TouchableOpacity
                        style={styles.sendButton}
                        onPress={sendMessage}
                        disabled={isSending}
                    >
                        <Text style={styles.confirmationButtonText}>
                            {isSending ? 'Sending...' : 'Send'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
         )}

         </SafeAreaView>
        </View>
    )}




    const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#b82d2d'
    },
    background: {
        position: 'absolute',
        left: -100,
        right: -100,
        top: -50,
        height:950
    },
    title: {
        fontFamily: 'Inter',
        fontWeight: 'bold',
        textAlign: 'center',
        fontSize: 35,
        top: 130,
        color: 'white'
    },
    subtitle: {
        fontFamily: 'Inter',
        textAlign: 'center',
        fontSize: 30,
        top: 140,
        color: 'white'
    },
    image: {
        height: 200,
        width: 400,
        top: 220,
    },
    pauseBtn: {
        backgroundColor: '#ffd979',
        height: 50,
        width: 90,
        alignItems:'center',
        justifyContent: 'center',
        borderRadius: 20,
    },
    recordingControls: {
        position: 'absolute',
        top: '50%',
        left: 0,
        right: 0,
        transform: [{ translateY: -80 }],
        alignItems: 'center',
        gap: -30,
    },
    timer: {
        fontFamily: 'Inter',
        fontSize: 35,
        color: '#ffd979',
        textAlign: 'center',
    },
    btnRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
    },
    stopImage: {
        width: 250,
        height: 250,
    },
    confirmationScreen: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 100,
    paddingBottom: 50,
},

confirmationTitle: {
    fontFamily: 'Inter',
    fontWeight: 'bold',
    fontSize: 30,
    color: 'white',
    textAlign: 'center',
},

playButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#ffda79',
    justifyContent: 'center',
    alignItems: 'center',
},

playTriangle: {
    width: 0,
    height: 0,
    borderTopWidth: 43,
    borderBottomWidth: 43,
    borderLeftWidth: 60,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: 'white',
    marginLeft: 12,
},

pauseSymbol: {
    width: 40,
    height: 55,
    borderLeftWidth: 13,
    borderRightWidth: 13,
    borderColor: 'white',
},

confirmationButtons: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
},

deleteButton: {
    backgroundColor: '#ff5f5b',
    width: 145,
    height: 60,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
},

sendButton: {
    backgroundColor: '#900000',
    width: 145,
    height: 60,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
},

confirmationButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
},
safeArea: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
},
backButton: {
    position: 'absolute',
    bottom: 50,
    left: 25,
    width: 60,
    height: 60,
    backgroundColor: '#ffd979',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
},
timerContainer: {
    width: '75%',
    maxWidth: 300,
    alignItems: 'center',
    gap: 10,
},

progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 10,
    overflow: 'hidden',
},

progressFill: {
    height: '100%',
    backgroundColor: '#ffd979',
    borderRadius: 10,
},

warningText: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
},
    })