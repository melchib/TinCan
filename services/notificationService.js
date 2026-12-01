import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

export async function requestNotificationPermission() {

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    
    let finalStatus = existingStatus;
    
    if (existingStatus !=- 'granted') {
        
        const { status } = await Notifications.requestPermissionsAsync();

        finalStatus = status;
    }

    return finalStatus == 'granted';
}

export async function registerForPushNotifications() {
    if (!Device.isDevice) {
        return null; //push notifications skipped on simulator
    }

    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
        return null;
    }
    
    const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId;

    if (!projectId) {
        throw new Error('EAS project ID not found');
    }

    const pushToken = await Notifications.getExpoPushTokenAsync({
        projectId: projectId
    });

    return pushToken.data;
}