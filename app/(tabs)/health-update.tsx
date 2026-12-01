import { View, Text, TextInput, Button } from "react-native";
import { useState } from "react";

export default function HealthUpdate() {
  const [temperature, setTemperature] = useState("");
  const [bp, setBp] = useState("");

  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 20 }}>Daily Health Update</Text>

      <TextInput
        placeholder="Temperature"
        value={temperature}
        onChangeText={setTemperature}
        style={{ borderWidth: 1, marginTop: 10, padding: 8 }}
      />

      <TextInput
        placeholder="Blood Pressure"
        value={bp}
        onChangeText={setBp}
        style={{ borderWidth: 1, marginTop: 10, padding: 8 }}
      />

      <Button title="Submit" onPress={() => alert("Health update saved")} />
    </View>
  );
}