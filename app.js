import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppRegistry,
  DeviceEventEmitter,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import GoogleAssistantHandler from './android/app/src/services/GoogleAssistantHandler';

import { apiService } from './apiService';



const STORAGE_KEY = 'rishtodo_tasks';

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastIntentReceived, setLastIntentReceived] = useState(null);
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
  const [isAppReady, setIsAppReady] = useState(false);
  
  const initializationRef = useRef(false);

  // Minimal initial render - show loading immediately
  useEffect(() => {
    // Quick synchronous setup only
    setIsAppReady(true);
    // Defer heavy operations to next tick
    const initTimer = setTimeout(() => {
      if (!initializationRef.current) {
        initializationRef.current = true;
        initializeApp();
      }
    }, 50); // Small delay to allow UI to render

    
     // Listen for Google Assistant events from native
    const subscription = DeviceEventEmitter.addListener('GoogleAssistantAction', (event) => {
      console.log('🎤 Received GoogleAssistantAction event:', event);
      if (event?.itemName) {
        GoogleAssistantHandler.callFastAPI(event.itemName);
        // Optionally add to local state/UI
        // addTaskQuick(event.itemName);
        Alert.alert('🎤 Google Assistant', `Task "${event.itemName}" added!`);
      }
    });
    
    
    return () => {
      clearTimeout(initTimer);
      subscription.remove();
    };
  }, []);

  // Separate initialization function
  const initializeApp = useCallback(async () => {
    try {
      console.log('🚀 Starting app initialization');
      
      // 1. Setup error handling (fast)
      setupErrorHandling();
      
      // 2. Setup deep linking (fast)
      setupDeepLinking();
      
      // 3. Load tasks (potentially slow - make it non-blocking)
      loadTasksAsync();
      
    } catch (error) {
      console.error('💥 App initialization error:', error);
      setLoading(false); // Still show the app even if init fails
    }
  }, []);

  // Non-blocking task loading
  const loadTasksAsync = useCallback(async () => {
    try {
      console.log('📖 Loading tasks async...');
      
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      
      if (stored) {
        const parsedTasks = JSON.parse(stored).map(task => {
          try {
            return {
              ...task,
              dueDate: new Date(task.dueDate),
              addedAt: new Date(task.addedAt)
            };
          } catch (dateError) {
            console.error('⚠️ Date parsing error for task:', task.id);
            return {
              ...task,
              dueDate: new Date(),
              addedAt: new Date()
            };
          }
        });
        
        setTasks(parsedTasks);
        updateStats(parsedTasks);
      }
    } catch (error) {
      console.error('💥 Error loading tasks:', error);
      // Don't show alert on startup - just log and continue
    } finally {
      setLoading(false);
    }
  }, []);

  // Simplified error handling setup
  const setupErrorHandling = useCallback(() => {
    try {
      if (global.ErrorUtils?.setGlobalHandler) {
        const originalHandler = global.ErrorUtils.setGlobalHandler;
        global.ErrorUtils.setGlobalHandler((error, isFatal) => {
          console.error('🚨 Global error:', error.message);
          if (originalHandler) originalHandler(error, isFatal);
        });
      }
    } catch (error) {
      console.error('Error setting up error handling:', error);
    }
  }, []);

  // Separate deep linking setup
  const setupDeepLinking = useCallback(() => {
    try {
      console.log('🔗 Setting up deep linking');
      
      // Handle incoming URLs
      const subscription = Linking.addEventListener('url', (event) => {
        console.log('📱 App received URL event:', event);
        if (event?.url) {
          if (Platform.OS === 'ios') {
            handleDeepLink_ios(event.url);
          } else if (Platform.OS === 'android') {
            handleDeepLink_android(event.url);
          }
        }
      });

      // Check initial URL (non-blocking)
      Linking.getInitialURL()
        .then((url) => {
          if (url) {
            console.log('🎯 App opened with initial URL:', url);
            // Small delay to ensure app is ready
            setTimeout(() => {
              if (Platform.OS === 'ios') {
                handleDeepLink_ios(url);
              } else if (Platform.OS === 'android') {
                handleDeepLink_android(url);
              }
            }, 100);
          } else {
            console.log('📱 App opened without URL (normal launch)');
          }
        })
        .catch((error) => {
          console.error('❌ Error getting initial URL:', error);
        });

      // Return cleanup function
      return () => {
        subscription?.remove();
      };
    } catch (error) {
      console.error('Error setting up deep linking:', error);
      return () => {}; // Return empty cleanup function
    }
  }, []);

  // iOS Deep link handler
  const handleDeepLink_ios = useCallback(async (url) => {
    try {
      console.log('🔗 iOS Deep link received:', url);
      setLastIntentReceived(url);

      if (!url || !url.includes('rishtodo://')) {
        console.log('❌ URL does not match app scheme or is null');
        return;
      }

      console.log('🔍 Processing iOS deep link URL:', url);
      
      // Handle the URL format: rishtodo://addtask?task=TaskName
      const urlParts = url.split('?');
      const baseUrl = urlParts[0];
      const queryString = urlParts[1];
      
      console.log('📊 Base URL:', baseUrl);
      console.log('📊 Query string:', queryString);
      
      if (baseUrl.includes('addtask') && queryString) {
        // Parse query parameters manually (React Native compatible)
        const taskDescription = parseQueryParam(queryString, 'task');
        const dueDateString = parseQueryParam(queryString, 'dueDate');
        
        console.log('📝 Extracted task:', taskDescription);
        console.log('📅 Extracted due date:', dueDateString);
        
        if (taskDescription && taskDescription.trim().length > 0) {
          // Parse due date if provided
          let dueDate = null;
          if (dueDateString) {
            try {
              dueDate = new Date(dueDateString);
              if (isNaN(dueDate.getTime())) {
                dueDate = null; // Invalid date
              }
            } catch (e) {
              console.log('⚠️ Invalid due date format, using default');
              dueDate = null;
            }
          }
          
          // Add the task
          console.log('➕ Adding task via iOS Siri intent...');
          const newTask = await addTaskQuick(taskDescription, dueDate);
          
          if (newTask) {
            console.log('✅ Task added successfully via iOS Siri:', newTask);
            
            // Show success alert
            Alert.alert(
              '🎤 Siri Task Added!',
              `Task "${taskDescription}" has been added to your list${dueDate ? ` with due date ${dueDate.toDateString()}` : ''}`,
              [{ text: 'Great!', style: 'default' }]
            );
          } else {
            console.log('❌ Failed to add task');
            Alert.alert('Error', 'Failed to add task from Siri');
          }
        } else {
          console.log('❌ No task description found in URL');
          Alert.alert('Error', 'No task description received from Siri');
        }
      } else {
        console.log('❌ URL format not recognized');
        Alert.alert('Error', 'Unrecognized Siri command format');
      }
    } catch (error) {
      console.error('💥 Error processing iOS deep link:', error);
      Alert.alert('Error', `Failed to process iOS Siri request: ${error.message}`);
    }
  }, []);

  // Android Deep link handler
  const handleDeepLink_android = useCallback(async (url) => {
    try {
      console.log('🔗 Android Deep link received:', url);
      setLastIntentReceived(url);

      if (!url || !url.includes('rishtodo://')) {
        console.log('❌ URL does not match app scheme or is null');
        return;
      }

      console.log('🔍 Processing Android deep link URL:', url);
      
      // Android-specific deep link handling can be different
      // For now, using similar logic but with Android-specific logging
      const urlParts = url.split('?');
      const baseUrl = urlParts[0];
      const queryString = urlParts[1];
      
      console.log('📊 Android Base URL:', baseUrl);
      console.log('📊 Android Query string:', queryString);
      
      if (baseUrl.includes('addtask') && queryString) {
        const taskDescription = parseQueryParam(queryString, 'task');
        const dueDateString = parseQueryParam(queryString, 'dueDate');
        
        console.log('📝 Android Extracted task:', taskDescription);
        console.log('📅 Android Extracted due date:', dueDateString);
        
        if (taskDescription && taskDescription.trim().length > 0) {
          let dueDate = null;
          if (dueDateString) {
            try {
              dueDate = new Date(dueDateString);
              if (isNaN(dueDate.getTime())) {
                dueDate = null;
              }
            } catch (e) {
              console.log('⚠️ Android: Invalid due date format, using default');
              dueDate = null;
            }
          }
          
          console.log('➕ Adding task via Android intent...');
          const newTask = await addTaskQuick(taskDescription, dueDate);
          
          if (newTask) {
            console.log('✅ Task added successfully via Android:', newTask);
            
            Alert.alert(
              '🤖 Android Task Added!',
              `Task "${taskDescription}" has been added to your list${dueDate ? ` with due date ${dueDate.toDateString()}` : ''}`,
              [{ text: 'Great!', style: 'default' }]
            );
          } else {
            console.log('❌ Failed to add Android task');
            Alert.alert('Error', 'Failed to add task from Android intent');
          }
        } else {
          console.log('❌ No task description found in Android URL');
          Alert.alert('Error', 'No task description received from Android intent');
        }
      } else {
        console.log('❌ Android URL format not recognized');
        Alert.alert('Error', 'Unrecognized Android intent format');
      }
    } catch (error) {
      console.error('💥 Error processing Android deep link:', error);
      Alert.alert('Error', `Failed to process Android intent: ${error.message}`);
    }
  }, []);

  // Combined deep link handler that routes to platform-specific handlers
  const handleDeepLinkSafe = useCallback(async (url) => {
    try {
      if (!url?.includes('rishtodo://')) return;
      
      console.log('🔗 Deep link received, routing to platform handler...');
      
      if (Platform.OS === 'ios') {
        await handleDeepLink_ios(url);
      } else if (Platform.OS === 'android') {
        await handleDeepLink_android(url);
      } else {
        console.log('⚠️ Unsupported platform:', Platform.OS);
      }
    } catch (error) {
      console.error('💥 Deep link routing error:', error);
    }
  }, [handleDeepLink_ios, handleDeepLink_android]);

  // Quick task addition (optimized)
  const addTaskQuick = useCallback(async (description, dueDate = null) => {
    try {
      if (!description?.trim()) return null;

      const trimmedDescription = description.trim();
      const taskDueDate = (dueDate instanceof Date && !isNaN(dueDate.getTime())) 
        ? dueDate 
        : new Date(Date.now() + 24 * 60 * 60 * 1000);

      const newTask = {
        id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        description: trimmedDescription,
        dueDate: taskDueDate,
        completed: false,
        addedAt: new Date(),
        source: 'intent',
        synced: false
      };

      const updatedTasks = [newTask, ...tasks];
      setTasks(updatedTasks);
      updateStats(updatedTasks);
      
      // Save to storage (non-blocking)
      saveTasksQuick(updatedTasks);
      
      // Try API in background (don't wait)
      apiService.addTask(trimmedDescription, taskDueDate)
        .then((result) => {
          if (result.success) {
            console.log('✅ Task synced to API');
          }
        })
        .catch((error) => {
          console.log('⚠️ API sync failed (continuing locally)');
        });
      
      return newTask;
    } catch (error) {
      console.error('💥 Error adding task:', error);
      return null;
    }
  }, [tasks]);

  // Quick save without blocking
  const saveTasksQuick = useCallback(async (tasksToSave) => {
    try {
      if (!Array.isArray(tasksToSave)) return;
      
      const serialized = JSON.stringify(tasksToSave, (key, value) => {
        return value instanceof Date ? value.toISOString() : value;
      });
      
      AsyncStorage.setItem(STORAGE_KEY, serialized);
    } catch (error) {
      console.error('💥 Error saving tasks:', error);
    }
  }, []);

  // Original functions (keep for compatibility)
  const saveTasks = useCallback(async (tasksToSave) => {
    try {
      const serialized = JSON.stringify(tasksToSave, (key, value) => {
        return value instanceof Date ? value.toISOString() : value;
      });
      await AsyncStorage.setItem(STORAGE_KEY, serialized);
    } catch (error) {
      console.error('💥 Error saving tasks:', error);
      throw error;
    }
  }, []);

  const updateStats = useCallback((taskList) => {
    const total = taskList.length;
    const completed = taskList.filter(t => t.completed).length;
    const pending = total - completed;
    setStats({ total, completed, pending });
  }, []);

  const toggleTask = useCallback(async (taskId) => {
    const updatedTasks = tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    setTasks(updatedTasks);
    updateStats(updatedTasks);
    saveTasksQuick(updatedTasks);
  }, [tasks, updateStats, saveTasksQuick]);

  const deleteTask = useCallback(async (taskId) => {
    const updatedTasks = tasks.filter(task => task.id !== taskId);
    setTasks(updatedTasks);
    updateStats(updatedTasks);
    saveTasksQuick(updatedTasks);
  }, [tasks, updateStats, saveTasksQuick]);

  const parseQueryParam = (queryString, paramName) => {
    try {
      const params = queryString.split('&');
      for (const param of params) {
        const [key, value] = param.split('=');
        if (key === paramName && value) {
          return decodeURIComponent(value);
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTasksAsync();
    setRefreshing(false);
  }, [loadTasksAsync]);

  // Show minimal loading screen initially
  if (!isAppReady) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: '#6366f1' }]}>
        <Text style={[styles.title, { color: 'white' }]}>Rishtodo 📝</Text>
      </View>
    );
  }

  // Show main loading for data
  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <View style={styles.header}>
          <Text style={styles.title}>Rishtodo 📝</Text>
          <Text style={styles.subtitle}>Siri-Enabled Task Manager</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.loadingText}>Loading tasks...</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <ScrollView 
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Rishtodo 📝</Text>
          <Text style={styles.subtitle}>Siri-Enabled Task Manager</Text>
        </View>

        {/* Stats Card */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#10b981' }]}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Done</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#f59e0b' }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>

        {/* Tasks Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tasks ({tasks.length})</Text>
          
          {tasks.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🎤</Text>
              <Text style={styles.emptyText}>No tasks yet!</Text>
              <Text style={styles.emptySubtext}>
                Try saying: "Hey Siri, add task to Rishtodo"
              </Text>
            </View>
          ) : (
            tasks.map((task) => (
              <View key={task.id} style={styles.taskItem}>
                <TouchableOpacity 
                  style={styles.taskContent}
                  onPress={() => toggleTask(task.id)}
                >
                  <View style={styles.taskHeader}>
                    <Text style={[
                      styles.taskDescription,
                      task.completed && styles.completedTask
                    ]}>
                      {task.completed ? '✅ ' : '⏳ '}{task.description}
                    </Text>
                    {task.source === 'intent' && (
                      <Text style={styles.siriTag}>🎤 Siri</Text>
                    )}
                  </View>
                  
                  <Text style={styles.taskDueDate}>
                    Due: {task.dueDate.toLocaleDateString()} at {task.dueDate.toLocaleTimeString()}
                  </Text>
                  
                  <Text style={styles.taskAddedAt}>
                    Added: {task.addedAt.toLocaleString()}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={() => deleteTask(task.id)}
                >
                  <Text style={styles.deleteButtonText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Instructions */}
        <View style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>🎤 How to use Siri Shortcuts:</Text>
          <Text style={styles.instructionsText}>
            1. Build and install this app on your device{'\n'}
            2. Go to iOS Settings → Siri & Search{'\n'}
            3. Add shortcut "Add task to Rishtodo"{'\n'}
            4. Say: "Hey Siri, add task to Rishtodo"{'\n'}
            5. Siri will ask for task description{'\n'}
            6. Your task appears here instantly! ✨
          </Text>
        </View>

        {/* Debug Info */}
        {__DEV__ && (
          <View style={styles.debugCard}>
            <Text style={styles.debugTitle}>Debug Info</Text>
            <Text style={styles.debugText}>
              URL Scheme: rishtodo://addtask{'\n'}
              Status: ✅ Listening for intents{'\n'}
              Last Intent: {lastIntentReceived || 'None'}
            </Text>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  subtitle: {
    fontSize: 16,
    color: '#e0e7ff',
    marginTop: 8,
  },
  statsCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6366f1',
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  section: {
    backgroundColor: 'white',
    margin: 16,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 20,
  },
  taskItem: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#6366f1',
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskContent: {
    flex: 1,
    padding: 16,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  taskDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  completedTask: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  siriTag: {
    fontSize: 12,
    backgroundColor: '#6366f1',
    color: 'white',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  taskDueDate: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  taskAddedAt: {
    fontSize: 12,
    color: '#9ca3af',
  },
  deleteButton: {
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 20,
  },
  instructionsCard: {
    backgroundColor: '#eff6ff',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 22,
  },
  debugCard: {
    backgroundColor: '#f3f4f6',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
  },
  debugTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4b5563',
    marginBottom: 8,
  },
  debugText: {
    fontSize: 12,
    color: '#6b7280',
    fontFamily: 'monospace',
    lineHeight: 18,
  },
});

AppRegistry.registerComponent('rishtodo', () => App);
//registerRootComponent(App);
export default App;
