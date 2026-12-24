import { Link } from 'expo-router';
import { Text, View } from 'react-native';
export default function NotFound() {
  return <View><Text>No such pond.</Text><Link href="/">Home</Link></View>;
}
