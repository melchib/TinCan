import { StyleSheet, Text, View, TouchableOpacity, TextInput } from 'react-native';
import { useCallback, useEffect, useState, useRef } from 'react';
import { loadMessages } from '../services/messageService';
import { FlatList } from 'react-native';
import { useWindowDimensions } from 'react-native';
import usePlayback from '../components/usePlayback';
import { useFocusEffect } from '@react-navigation/native';
import ProfileIcon from '../components/ProfileIcon';
import { getGroupData, getGroupMemberDetails } from '../services/groupService';
import GroupMemberBubbles from '../components/GroupMemberBubbles';
import Octicons from '@expo/vector-icons/Octicons';
import { MaterialIcons } from '@expo/vector-icons';
import { markAsListened, getListenedMessages } from '../services/listeningHistoryService';
import { auth } from '../firebaseConfig';
import { SafeAreaView } from 'react-native-safe-area-context';
import { animated } from '@expo/ui/jetpack-compose/modifiers';

function formatDuration(duration){
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);

    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}



export default function GroupInboxScreen({ navigation, route }) {
    const { groupID, groupMembers } = route.params;
    const [groupName, setGroupName] = useState(route.params.groupName);
    const { playRecording, stopPlayback, isPlaying, playingUri, didJustFinish } = usePlayback();
    const [messages, setMessages] = useState([]);
    const [memberColors, setMemberColors] = useState({});
    const [memberDetails, setMemberDetails] = useState([]);
    const [initialIndex, setInitialIndex] = useState(null);
    const [memoSectionHeight, setMemoSectionHeight] = useState(0);
    const [listenedMessages, setListenedMessages] = useState(new Set());
    const flatListRef = useRef(null);
    const completionHandled = useRef(false);
    
    const { width } = useWindowDimensions();

    const cardWidth = Math.min(width * 0.84, 360);
    const cardHeight = Math.min(400, Math.max(0, memoSectionHeight - 25));
    const compactCard = cardHeight < 350;
    const cardMargin = 8;
    const snapInterval = cardWidth + cardMargin * 2;

    const sidePadding = (width - snapInterval) / 2;
    
    useFocusEffect(
        useCallback(() => {
            let active = true;

            async function fetchGroupData() {
                try {
                    const [groupMessages, groupData, listenedMessages] = await Promise.all([
                        loadMessages(groupID),
                        getGroupData(groupID),
                        getListenedMessages(groupID)
                    ]);

                    const oldestUnheardIndex = groupMessages.findLastIndex(
                        message =>
                            !listenedMessages.has(message.id) &&
                            message.senderID !== auth.currentUser?.uid
                    );
                    
                    const initialIndex = oldestUnheardIndex === -1 ? 0
                        : oldestUnheardIndex;

                    console.log('Oldest unheard index:', oldestUnheardIndex);
                    console.log('Initial index:', initialIndex);
                    console.log('Starting memo:', groupMessages[initialIndex]?.id);
                
                    const members = await getGroupMemberDetails(groupData);

                    if (active) {
                        setMessages(groupMessages);  
                        setMemberColors(groupData.memberColors);
                        setMemberDetails(members);
                        setGroupName(groupData.groupName);
                        setInitialIndex(initialIndex);
                        setListenedMessages(listenedMessages);
                    }

                } catch (error) {
                    console.error("Error loading group data:", error);
                }
            }

            fetchGroupData();
            
            return () => {
                active = false;
                stopPlayback();
            };
        }, [groupID])
    );

    // useEffect(() => {
    //     if (initialIndex !== null && messages.length > 0) {
    //         flatListRef.current?.scrollToIndex({
    //             index: initialIndex,
    //             animated: false,

    //         })
    //     }
    // }, [initialIndex, messages]);

    useEffect(() => {
        if (initialIndex === null || messages.length === 0) {
            return;
        }

        flatListRef.current?.scrollToIndex({
            index: 0,
            animated: false
        });

        if (initialIndex === 0) return;

        const timer = setTimeout(() => {
            flatListRef.current?.scrollToIndex({
                index: initialIndex,
                animated: true
            });
        }, 250);

        return () => clearTimeout(timer);
    }, [initialIndex, messages]);

    function playNextMemo(currentIndex) {
        const nextIndex = currentIndex - 1;

        if (nextIndex < 0) return;

        const nextMessage = messages[nextIndex];

        if (!nextMessage?.audioURL) return;

        console.log("Autoplay next memo:", {
            currentIndex,
            nextIndex,
            messageID: nextMessage.id,
            sender: nextMessage.displayName
        });

        playRecording(
            nextMessage.audioURL, 
            nextMessage.displayName, 
            groupName,
            true
        );
        
        try {
            flatListRef.current?.scrollToIndex({
                index: nextIndex,
                animated: true
            });
        } catch (error) {
            console.warn('Unable to scroll to next memo:', error);
        }
    
    }

    useEffect(() => {
        console.log('Playback status:', {
            didJustFinish,
            playingUri,
            completionHandled: completionHandled.current
        });

        if (!didJustFinish) {
            completionHandled.current = false;
            return;
        }

        if (!playingUri || completionHandled.current) {
            return;
        }

        const finishedIndex = messages.findIndex(
            message => message.audioURL === playingUri
        );

        if (finishedIndex === -1) return;

        const finishedMessage = messages[finishedIndex];

        completionHandled.current = true;

        if (finishedMessage.senderID !== auth.currentUser?.uid) {
            markAsListened(groupID, finishedMessage.id)
                .then(() => {
                    setListenedMessages(previous =>
                        new Set([...previous, finishedMessage.id])
                    );
                    console.log(
                        'Memo marked as heard:',
                        finishedMessage.id
                    );
                })
                .catch(error => {
                    console.error('Error marking memo as heard:', error);
                });
        }
        playNextMemo(finishedIndex);

    }, [didJustFinish, playingUri, messages, groupID]);


    return (
        <SafeAreaView style={styles.container}>
        <View style={styles.header}>
            <TouchableOpacity 
                style={styles.settingsButton}
                onPress={() => navigation.navigate('GroupSettings', {groupID})}>
                <MaterialIcons name="settings" size={24} color="#3c78d8ff" />
            </TouchableOpacity>
            <Text style={styles.title}>
                {groupName}
            </Text>

            <View style={styles.groupMembersContainer}>
                <GroupMemberBubbles
                    members = {memberDetails}
                    size = {40}
                    maxVisible={6}
                />
            </View>
            </View>
            <View 
                style={styles.memoSection}
                onLayout={(event) =>
                    setMemoSectionHeight(event.nativeEvent.layout.height)
                }
            >
            <FlatList 
                style={{ flex:1 }}
                showsHorizontalScrollIndicator={false}
                data={messages}
                keyExtractor={(item) => item.id}
                horizontal
                inverted
                extraData={listenedMessages}
                ref={flatListRef}
                getItemLayout={(data, index) => ({
                    length: snapInterval,
                    offset: snapInterval * index,
                    index: index
                })}
                snapToInterval={snapInterval}
                snapToAlignment='start'
                decelerationRate='fast'
                
                contentContainerStyle={{
                    paddingHorizontal: Math.max(0, sidePadding),
                    alignItems: 'flex-start',
                    paddingTop: 25
                }}
                renderItem={({ item }) => (
                    <View style={[styles.messageCard, { 
                        width: cardWidth,
                        height: cardHeight,
                        padding: compactCard ? 10 : 20
                        }
                        ]}>
                        {!listenedMessages.has(item.id) && 
                            item.senderID !== auth.currentUser?.uid && (
                                <View style={styles.newCard}>
                                    <Text style={styles.newText}>NEW</Text>
                                </View>
                            )
                        }
                        <View style={styles.profilePhotoSpot}>
                            <ProfileIcon
                                displayName={item.displayName}
                                color={memberColors[item.senderID] ?? '#cfcbcb'}
                                size={compactCard ? 60 : 80}
                            />
                        </View>
                        <View style={[
                            styles.playButtonBg,
                            compactCard && {
                                width: 75,
                                height: 75
                            }
                            ]}>
                        <TouchableOpacity
                            onPress={() => playRecording(
                                item.audioURL,
                                item.displayName,
                                groupName
                            )}
                        >
                            {isPlaying && playingUri === item.audioURL ? (
                            <View style={styles.pauseSymbol} />
                            ) : (
                            <View style={styles.playIcon} />
                            )}
                        </TouchableOpacity>
                        
                        </View>
                        <Text style = {styles.lengthText}>{formatDuration(item.duration)}</Text>
                        <Text style = {styles.name}>{item.displayName}</Text>
                        <Text style = {styles.dateText}>{item.dateSent}</Text>
                        <Text>{item.timeSent}</Text>
                    </View>
                )}
            />
            </View>
            <View style={styles.footer}>
            
                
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
                
            
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => navigation.navigate("RecordScreen", {
                        groupID,
                        groupName,
                        groupMembers
                    })}>
                    <Text style={{fontSize: 50, color:"#743f43"}}>
                        +
                    </Text>
                </TouchableOpacity>

            </View>
        </SafeAreaView>
        
    )}
    const styles= StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffada8',

    },
    memoSection: {
        flex: 1,
        minHeight: 0,
        width: '100%',
        justifyContent: 'center',
    },
    title: {
        fontFamily: 'Inter',
        fontWeight: 'bold',
        textAlign: 'center',
        fontSize: 35,
        color: 'white',
    },
    messageCard: {
        backgroundColor: '#f8f4ee',
        borderRadius: 100,
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginHorizontal: 8,
        padding: 20,
        gap: 5
    },
    addButton: {
        height: 85,
        width: 85,
        backgroundColor: '#ffd979',
        borderRadius: 45,
        alignItems: 'center',
        justifyContent: 'center',
    },
    name: {
        fontFamily: 'Inter',
        color: '#fb6058',
        fontSize: 30,
        fontWeight: 'bold'
    },
    lengthText: {
        fontFamily: 'Inter',
        color: '#810100',
        fontSize: 15,
        fontWeight: '400'
    },
    dateText: {
        fontFamily: 'Inter',
        color: '#625f5f',
        fontSize: 18,
        fontWeight: '900'
    },
    playButtonBg: {
        marginBottom: 5,
        width: 100,
        height: 100,
        borderRadius: 70,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#b82d2d'
  },
playIcon: {
    width: 0,
    height: 0,
    borderTopWidth: 25,
    borderBottomWidth: 25,
    borderLeftWidth: 35,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: 'white',
    marginLeft: 12,
  },
  profilePhotoSpot: {
    marginBottom: 10,
  
  },
  pauseSymbol: {
    width: 40,
    height: 55,
    borderLeftWidth: 13,
    borderRightWidth: 13,
    borderColor: 'white',
},
settingsButton: {
    backgroundColor: 'white',
    width: 45,
    height: 45,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
},
backButton: {
    height: 60,
    width: 60,
    backgroundColor: '#fb6058',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',

},
groupMembersContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
},
newCard: {
    position: 'absolute',
    top: 20,
    backgroundColor: '#ffd979',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
},
newText: {
    color: '#743f43',
    fontWeight: 'bold',
    fontSize: 12
},
header: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 10,
    alignItems: 'center',
    gap: 12,
},
footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 15,
    width: '100%',
},
    });