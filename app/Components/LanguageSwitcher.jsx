import { View } from "react-native";
import { Picker } from "@react-native-picker/picker";
import i18n from "../i18n";
import { useState } from "react";

export default function LanguageSwitcher() {
  const [language, setLanguage] = useState(i18n.language);

  const changeLanguage = (lang) => {
    setLanguage(lang);       // update picker state
    i18n.changeLanguage(lang); // change i18n language
  };

  return (
    <View
  style={{
    width: 130,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    backgroundColor: "#fff",
  }}
>
  <Picker
    selectedValue={language}
    onValueChange={(itemValue) => changeLanguage(itemValue)}
    style={{ height: 60, width: "100%" }}
  >
    <Picker.Item label="English" value="en" />
    <Picker.Item label="தமிழ்" value="ta" />
  </Picker>
</View>
  );
}