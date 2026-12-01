import { View, Text, StyleSheet } from 'react-native';
import ProfileIcon from './ProfileIcon';

export default function GroupMemberBubbles({
    members = [],
    size = 30,
    maxVisible = 3
}) {
    const extraCount = Math.max(0, members.length - maxVisible);

    return (
        <View style={styles.container}>

            {members.slice(0, maxVisible).map((member) => (
                <View
                    key={member.id}
                    style={styles.memberBubble}
                >
                    <ProfileIcon
                        displayName={member.displayName}
                        color={member.color}
                        size={size}
                    />
                </View>
            ))}

            {extraCount > 0 && (
                <View
                    style={[
                        styles.extraBubble,
                        {
                            width: size,
                            height: size,
                            borderRadius: size / 2
                        }
                    ]}
                >
                    <Text style={styles.extraText}>
                        +{extraCount}
                    </Text>
                </View>
            )}

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    memberBubble: {
        marginLeft: -8,
    },

    extraBubble: {
        backgroundColor: '#e4d9d5',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -8,
    },

    extraText: {
        color: '#743f43',
        fontSize: 12,
        fontWeight: 'bold',
    },
});