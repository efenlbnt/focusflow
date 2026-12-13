import { StyleSheet, Text, View } from 'react-native';

export default function FocusScreen() {
  return (
    <View style={styles.container}>
      <Text>Odak</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
