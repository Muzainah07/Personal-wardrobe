import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fontSizes, fontWeights, radii, shadows, spacing } from '../../theme';

/**
 * Prominent center tab button for the "Add Item" tab.
 * Uses translateY instead of negative layout margins so touch targets stay
 * reliable across Android, iOS, and Expo Web.
 */
function AddItemTabButton({ onPress, onLongPress, accessibilityState, testID }) {
  const isFocused = Boolean(accessibilityState?.selected);

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityLabel="Add Item"
      accessibilityState={accessibilityState}
      style={({ pressed }) => [styles.addButtonWrapper, pressed && styles.addButtonPressed]}
    >
      <View
        style={[
          styles.addCircle,
          shadows.md,
          isFocused && styles.addCircleFocused,
        ]}
      >
        <Ionicons name="add" size={28} color={colors.onAccent} />
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.addLabel,
          { color: isFocused ? colors.primary : colors.textSecondary },
        ]}
      >
        Add Item
      </Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === 'web' ? spacing.sm : Math.max(insets.bottom, spacing.sm);
  const tabBarHeight = 62 + bottomPadding;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
        tabBarStyle: [
          styles.tabBar,
          shadows.sm,
          {
            height: tabBarHeight,
            paddingBottom: bottomPadding,
          },
        ],
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarAccessibilityLabel: 'Home tab',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="closet"
        options={{
          title: 'My Closet',
          tabBarAccessibilityLabel: 'My Closet tab',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'shirt' : 'shirt-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="add"
        options={{
          title: 'Add Item',
          tabBarAccessibilityLabel: 'Add Item tab',
          tabBarButton: (props) => <AddItemTabButton {...props} />,
        }}
      />

      <Tabs.Screen
        name="outfits"
        options={{
          title: 'Outfits',
          tabBarAccessibilityLabel: 'Outfits tab',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'layers' : 'layers-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarAccessibilityLabel: 'Profile tab',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
    overflow: 'visible',
  },
  tabItem: {
    minHeight: 48,
    paddingVertical: spacing.xxs,
  },
  tabLabel: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0,
  },
  addButtonWrapper: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xxs,
  },
  addButtonPressed: {
    opacity: 0.9,
  },
  addCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: -12 }],
    marginBottom: -10,
  },
  addCircleFocused: {
    backgroundColor: colors.primary,
  },
  addLabel: {
    fontSize: fontSizes.xs,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0,
  },
});
