import { View, Text, FlatList, StyleSheet, SafeAreaView } from "react-native";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPatientAlerts, translateToTamil } from "../Services/authService";
import i18n from "i18next";

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, [i18n.language]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);

      const patientId = await AsyncStorage.getItem("patientId");

      const res = await getPatientAlerts(patientId);

      let alertData = res.data;

      // 🔥 Translate if Tamil
      if (i18n.language === "ta") {
        alertData = await translateAlerts(alertData);
      }

      setAlerts(alertData);
      setSummary(res.summary);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // 🔥 Translation function
  const translateAlerts = async (data) => {
    try {
      const translateText = async (text) => {
        if (!text) return text;
        return await translateToTamil(text);
      };

      for (let item of data) {
        item.title = await translateText(item.title);
        item.message = await translateText(item.message);
        item.priority = await translateText(item.priority);
        item.status = await translateText(item.status);
      }

      return data;
    } catch (err) {
      console.log("Alert Translation Error:", err);
      return data;
    }
  };

  const getPriorityColor = (priority) => {
    if (priority?.toUpperCase().includes("HIGH")) return "#EF5350";
    if (priority?.toUpperCase().includes("MEDIUM")) return "#FFA726";
    if (priority?.toUpperCase().includes("LOW")) return "#66BB6A";
    return "#999";
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading alerts...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      
      {/* Summary */}
      {summary && (
        <View style={styles.summary}>
          <Text>Total: {summary.total}</Text>
          <Text>Unread: {summary.unread}</Text>
        </View>
      )}

      {/* Alerts List */}
      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id.toString()}
       renderItem={({ item }) => (
  <View
    style={[
      styles.card,
      { borderLeftColor: getPriorityColor(item.priority) },
    ]}
  >
    {/* Header */}
    <View style={styles.header}>
      <Text style={styles.title}>{item.title}</Text>

      <View
        style={[
          styles.priorityBadge,
          { backgroundColor: getPriorityColor(item.priority) },
        ]}
      >
        <Text style={styles.priorityText}>{item.priority}</Text>
      </View>
    </View>

    {/* Message */}
    <Text style={styles.message}>{item.message}</Text>

    {/* Footer */}
    <View style={styles.footer}>
      <Text style={styles.time}>
        🕒 {new Date(item.created_at).toLocaleString()}
      </Text>

      <Text
        style={[
          styles.status,
          { color: item.is_read ? "#4CAF50" : "#E53935" },
        ]}
      >
        {item.is_read ? "✔ Read" : "● Unread"}
      </Text>
    </View>
  </View>
)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: "#F5F5F5" },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  summary: {
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },

  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  title: { fontSize: 16, fontWeight: "bold" },

  message: { marginTop: 5, fontSize: 14 },

  meta: { marginTop: 5, fontSize: 12, color: "#777" },

  status: { marginTop: 5, fontSize: 12 },

  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  priorityText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
});