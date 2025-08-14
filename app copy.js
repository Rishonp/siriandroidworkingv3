import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { Alert, AppRegistry, StyleSheet, Text, View } from 'react-native';

export default function App() {
  useEffect(() => {
    console.log('App started - Intents should be registered now');
    //console.log('calling donating task ');
    //donateAddTask("Buy milk", new Date("2025-08-13T12:00:00Z"));
    



    const handleDeepLink = (event) => {
      console.log('Deep link received:', event.url);
       
      
      const url = event.url;
      
      if (url.includes('rishtodo://task')) {
        // Extract query parameters manually without URLSearchParams
        const urlParts = url.split('?');
        if (urlParts.length > 1) {
          const queryString = urlParts[1];
          
          // Parse query parameters manually
          const params = {};
          queryString.split('&').forEach(param => {
            const [key, value] = param.split('=');
            if (key && value) {
              params[key] = decodeURIComponent(value);
            }
          });
          
          const description = params.description;
          const dueDate = params.dueDate;
          
          console.log('Manual parsed description:', description);
          console.log('Manual parsed dueDate:', dueDate);
          
          if (description && dueDate) {
            const parsedDate = new Date(dueDate);
            console.log(`Task Description: ${description}`);
            console.log(`Due Date: ${parsedDate.toLocaleDateString()}`);
            
            // Show an alert to confirm task was received
            Alert.alert('New Task Added', `Task: ${description}\nDue: ${parsedDate.toLocaleDateString()}`);
          } else {
            console.log('Missing description or dueDate parameters');
          }
        } else {
          console.log('No query parameters found');
        }
      } else {
        console.log('URL does not match expected format');
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);

    // Handle initial URL if app was opened via deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('Initial URL:', url);
        handleDeepLink({ url });
      } else {
        console.log('App opened without a URL');
      }
    });

    return () => {
      subscription?.remove();
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Hello World!</Text>
      <Text style={styles.subtitle}>Rishtodo App</Text>
      <Text style={styles.debug}>Check console for deep link logs</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
  debug: {
    fontSize: 12,
    color: '#999',
    marginTop: 20,
  },
});

AppRegistry.registerComponent('main', () => App);