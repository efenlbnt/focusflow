import { StyleSheet, Text, View } from 'react-native';

export default function HabitsScreen() {
  return (
    <View style={styles.container}>
      <Text>Alışkanlıklar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
