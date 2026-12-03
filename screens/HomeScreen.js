import { useEffect, useState } from 'react';
import { View,Text, TextInput, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FlatList } from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { getUserGroups } from '../services/groupService';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { logOut } from '../services/userService';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import GroupMemberBubbles from '../components/GroupMemberBubbles';


export default function HomeScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const [groups, setGroups] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isVisible, setIsVisible] = useState(false);
    const [userSettingIsVisible, setUserSettingIsVisible] = useState(false);

    useFocusEffect(
        useCallback(() => {

            setIsVisible(false);
            setUserSettingIsVisible(false);
            async function refreshGroups() {
                const user = auth.currentUser;

                if (!user) return;
                
                try {
                    const userGroups = await getUserGroups(user.uid);
                    setGroups(userGroups);
                } catch (error) {
                    console.log("Error refreshing groups:", error);
                }
            }

            refreshGroups();
        }, [])
    )

    function handleAddButtonPress(){
        if (isVisible) { 
            setIsVisible(false);
        } else {
            setIsVisible(true);
        }
    }

    function handleSettingsPress() {
        setUserSettingIsVisible(!userSettingIsVisible);
    }

    async function handleLogout(){
        try{ 
            await logOut();
            console.log("user logged out")
        } catch (error) {
            console.log('Logout error:', error)
        }
    }

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user){
                setGroups([]);
                setIsLoading(false);
                return;
            }
            try {
                setIsLoading(true);
                setErrorMessage('');

                const userGroups = await getUserGroups(user.uid);

                setGroups(userGroups);
            } catch (error) {
                // console.log('Groups error code:', error.code);
                // console.log('Groups error message:', error.message);
            } finally {
                setIsLoading(false);
            }
        });
        return unsubscribe
    }, []);
    
    return(
        <View style={styles.container}>

        <LinearGradient
        colors={['#f7eaea', '#f97c75']}
        style={styles.background}
        />
        <SafeAreaView style={styles.safeArea}>
            <Image 
                source={require('../icons/tincanlogo.png')}
                style={styles.logo}
                resizeMode="contain"
            />
            <View style={[
                styles.settingsContainer,
                { top: insets.top + 10 }
                ]}>

                {userSettingIsVisible && (
                    <View style={styles.settingsMenu}>
                        <TouchableOpacity
                            style={styles.settingsMenuButton}
                            onPress={handleLogout}
                            >
                                <Text style={styles.btnText}>Log out</Text>
                            </TouchableOpacity>
                    </View>
                )}

                <TouchableOpacity
                    style={styles.settingsButton}
                    onPress={handleSettingsPress}
                    >
                    <Text style={{ fontSize: 30, color: '#743f43' }}>...</Text>
                </TouchableOpacity>
            </View>
            

            <View style={styles.spotlight}>

                    {/* Header text */}
                <View style={styles.headerBar}>
                    <Text style={styles.title}>My Groups</Text>

                    {isVisible && (
                        <View style={styles.addButtonMenu}>
                            <View style={styles.menuBump} />
                            <TouchableOpacity style={styles.menuButtons}
                            onPress={() => navigation.navigate('CreateGroup')}>
                                <Text style={styles.btnText}>Create Group</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.menuButtons}
                            onPress={() => navigation.navigate('JoinGroup')}>
                                <Text style={styles.btnText}>Join group via code</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    <TouchableOpacity
                        style={styles.addButton}
                        onPress={handleAddButtonPress}
                    >
                        <Text style={{ fontSize: 32, color: '#743f43' }}>+</Text>
                    </TouchableOpacity>
                </View>


                    <FlatList 
                        style={styles.FlatList}
                        data={groups}
                        horizontal={false}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.groupListContent}
                        renderItem={({ item }) => (
                            <TouchableOpacity 
                            onPress={() => navigation.navigate("GroupInbox", {
                                groupID: item.id,
                                groupName: item.groupName,
                                groupMembers: item.members.displayName
                            })}
                            >
                                <View style={styles.groupBubble}>
                                    <Text style={styles.groupName}>
                                        {item.groupName}
                                    </Text>
                                    <GroupMemberBubbles
                                        members={item.memberDetails}
                                        size={30}
                                        maxVisible={3}
                                    />
                                </View>
                            </TouchableOpacity>
                            )}
                            ListEmptyComponent={
                                <Text style={styles.emptyText}>
                                    {isLoading ? 'Loading groups...' : errorMessage || 'Press the plus button to join a group!'}
                                </Text>
                            }
                     />
                    </View>
            </SafeAreaView>
        </View>
    )
}
const styles = StyleSheet.create({
container: {
    flex: 1,
  },
  logo: {
    width: '60%',
    height: 130,
    marginTop: 0,
    marginBottom: 30,
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 15
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    zIndex: 300,
  },
  addButton: {
    backgroundColor: 'white',
    width: 45,
    height: 45,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 300
  },
  logoSection: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    paddingBottom: 15
  },
  background: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
},
  spotlight: {
    backgroundColor: '#ffada8',
    flex: 1,
    minHeight: 0,
    width: '90%',
    borderRadius: 35
  },
  title: {
    fontFamily: 'Inter',
    fontWeight: 'bold',
    fontSize: 35,
    flexShrink: 1,
    color: 'white'
  },
  groupList: {
    flex: 1
  },
  groupListContent: {
    paddingBottom: 20,
    paddingHorizontal: 12,
    gap: 12,
    alignItems: 'stretch'
  },
  FlatList: {
    width: '100%',
    flex: 1,
    minHeight: 0,
    // marginTop: 45,
    marginBottom: 3
},
  groupBubble: {
    backgroundColor: '#f8f3ec',
    height: 80,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  memberBubbles: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  groupName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#743f43',
    flex: 1,
    marginRight: 10
  },
  emptyText: {
    color: '#743f43',
    fontSize: 16,
    marginTop: 10,
},

addButtonMenu: {
    position: 'absolute',
    top: 62,
    right: 10,
    width: '80%',
    maxWidth: 300,
    backgroundColor: '#ffd34f',
    borderRadius: 30,
    padding: 20,
    gap: 10,
    zIndex: 200,
    overflow: 'visible'
},
menuBump: {
    position: 'absolute',
    top: -54,
    right: 0,
    width: 65,
    height: 80,
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    backgroundColor: '#ffd34f',
},
menuButtons: {
    borderRadius: 28,
    paddingVertical: 19,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: '#ec6b6b',
    marginTop: 10,
},
btnText: {
    color:'white',
    fontWeight:'bold',
    fontSize: 15
},
settingsContainer: {
    position: 'absolute',
    left: 15,
    zIndex: 1000,
    elevation: 10,
},

settingsButton: {
    backgroundColor: 'white',
    width: 45,
    height: 45,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 300,
},

settingsMenu: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 220,
    backgroundColor: '#ffffff',
    borderRadius: 25,
    padding: 15,
    paddingTop: 60,
    zIndex: 200,
},

settingsMenuButton: {
    backgroundColor: '#ec6b6b',
    paddingVertical: 15,
    paddingHorizontal: 8,
    borderRadius: 20,
    alignItems: 'center',
},
memberBubble: {
    marginLeft: -6
},
extraMembersBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#e4d9d5',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8
},
extraMembersText: {
    color: '#743f43',
    fontSize: 12,
    fontWeight: 'bold',
}
});