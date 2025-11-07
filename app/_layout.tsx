import { Stack } from "expo-router";

export default function RootLayout() {
return (
    <Stack
      screenOptions={{ 
        // This option hides the navigation header bar for ALL screens
        headerShown: false, 
      }}
    >
      {/* Your screens go here, like <Stack.Screen name="index" /> */}
    </Stack>
  );
}
