import { Tabs, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../Components/LanguageSwitcher";
import { TouchableOpacity, Alert, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function TabsLayout() {
  const { t } = useTranslation();

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          onPress: async () => {
            await AsyncStorage.removeItem("username");
            await AsyncStorage.removeItem("token");
  await AsyncStorage.removeItem("refreshToken");
  await AsyncStorage.removeItem("currentUser");
            router.replace("/(auth)/login");
          },
        },
      ]
    );
  };

  return (
    
    <Tabs
      screenOptions={{
        
        tabBarActiveTintColor: "#2563eb",
        tabBarInactiveTintColor: "gray",
        

        headerRight: () => (
          <View style={{ flexDirection: "row", alignItems: "center", marginRight: 10 }}>
            
            {/* Language */}
            <LanguageSwitcher />

            {/* Logout */}
            <TouchableOpacity
              onPress={handleLogout}
              style={{ marginLeft: 12 }}
            >
              <Ionicons name="log-out-outline" size={24} color="red" />
            </TouchableOpacity>

          </View>
          
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.home"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="health-update"
        options={{
          title: t("tabs.health"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="heart" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
  name="food"
  options={{
    title: t("tabs.food"),
    tabBarIcon: ({ color, size }) => (
      <Ionicons name="restaurant" size={size} color={color} />
    ),
  }}
/>

      <Tabs.Screen
        name="medication"
        options={{
          title: t("tabs.medication"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="medkit" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="alerts"
        options={{
          title: t("tabs.alerts"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="alert-circle" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}