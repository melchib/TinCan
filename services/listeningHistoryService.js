import {
    collection,
    doc,
    setDoc,
    getDocs,
    serverTimestamp
} from 'firebase/firestore';

import { db, auth } from '../firebaseConfig';
import { snap } from '@expo/ui/jetpack-compose/modifiers';

export async function markAsListened(groupID, messageID) {
    const userID = auth.currentUser?.uid;
    if (!userID) {
        throw new Error("User must be signed in.")
    }
    const listenedRef = doc(db, 'users', userID, 
        'listeningHistory', groupID, 'messages', 
        messageID
    );
    
    await setDoc(listenedRef, {
        listenedAt: serverTimestamp()
    });

}
export async function getListenedMessages(groupID) {
    const userID = auth.currentUser?.uid;

    if (!userID) {
        throw new Error('User must be signed in');
    }
    const listenedRef = collection(
        db,
        'users',
        userID,
        'listeningHistory',
        groupID,
        'messages'
    );

    const snapshot = await getDocs(listenedRef);

    return new Set(
        snapshot.docs.map(document => document.id)
    );

}