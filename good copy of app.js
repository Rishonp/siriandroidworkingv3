import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
////import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppRegistry,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiService } from './apiService';

const STORAGE_KEY = 'rishtodo_tasks';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastIntentReceived, setLastIntentReceived] = useState(null);
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });



// In your component, use AsyncStorage.getItem and AsyncStorage.setItem
// Updated loadTasks with better error handling
const loadTasks = useCallback(async () => {
  try {
    //console.log('📖 Loading tasks from storage...');
    
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    //console.log('📦 Raw stored data:', stored ? 'Found data' : 'No data');
    
    if (stored) {
      const parsedTasks = JSON.parse(stored).map(task => {
        try {
          return {
            ...task,
            dueDate: new Date(task.dueDate),
            addedAt: new Date(task.addedAt)
          };
        } catch (dateError) {
          console.error('⚠️ Error parsing dates for task:', task.id, dateError);
          // Return task with default dates if parsing fails
          return {
            ...task,
            dueDate: new Date(),
            addedAt: new Date()
          };
        }
      });
      
      //console.log('📊 Loaded tasks count:', parsedTasks.length);
      setTasks(parsedTasks);
      updateStats(parsedTasks);
    } else {
      //console.log('📭 No stored tasks found, starting fresh');
      setTasks([]);
      updateStats([]);
    }
  } catch (error) {
    console.error('💥 Error loading tasks:', error);
    Alert.alert('Loading Error', 'Failed to load tasks. Starting fresh.');
    
    // Set empty state on error
    setTasks([]);
    updateStats([]);
  } finally {
    setLoading(false);
  }
},[] );

// Updated saveTasks with better error handling
const saveTasks = useCallback(async (tasksToSave) => {
  try {
    console.log('💾 Saving tasks to storage, count:', tasksToSave.length);
    
    // Validate tasks array
    if (!Array.isArray(tasksToSave)) {
      throw new Error('Tasks must be an array');
    }
    
    // Serialize with error handling
    const serialized = JSON.stringify(tasksToSave, (key, value) => {
      // Handle Date objects
      if (value instanceof Date) {
        return value.toISOString();
      }
      return value;
    });
    
    await AsyncStorage.setItem(STORAGE_KEY, serialized);
    console.log('✅ Tasks saved successfully');
    
  } catch (error) {
    console.error('💥 Error saving tasks:', error);
    Alert.alert('Storage Error', `Failed to save tasks: ${error.message}`);
    throw error; // Re-throw to handle in calling function
  }
}, []);

  // Update statistics
  const updateStats = useCallback((taskList) => {
    const total = taskList.length;
    const completed = taskList.filter(t => t.completed).length;
    const pending = total - completed;
    setStats({ total, completed, pending });
  }, []);

  // Add a new task
 // Updated addTask function with better error handling
// Replace your existing addTask function with this version
const addTask = useCallback(async (description, dueDate = null) => {
  try {
    console.log('📝 addTask called with:', { description, dueDate });
    
    if (!description || description.trim().length === 0) {
      console.log('❌ Empty task description provided');
      Alert.alert('Error', 'Task description cannot be empty');
      return null;
    }

    const trimmedDescription = description.trim();
    console.log('✂️ Trimmed description:', trimmedDescription);

    // Validate and set due date
    let taskDueDate;
    if (dueDate && dueDate instanceof Date && !isNaN(dueDate.getTime())) {
      taskDueDate = dueDate;
    } else {
      // Default to tomorrow
      taskDueDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
    console.log('AAAAAAAAAAAAA');
    console.log('📅 Task due date set to:', taskDueDate);

    // Try to add task to API first
    console.log('🌐 Attempting to add task to API...');
    const apiResult = await apiService.addTask(trimmedDescription, taskDueDate);
    
    if (apiResult.success) {
      console.log('✅ Task added to API successfully:', apiResult.data);
    } else {
      console.warn('⚠️ API add failed, continuing with local storage:', apiResult.error);
      // Continue with local storage even if API fails
    }

    // Create local task object
    const newTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      description: trimmedDescription,
      dueDate: taskDueDate,
      completed: false,
      addedAt: new Date(),
      source: 'intent', // Track if added via Siri
      apiId: apiResult.success ? apiResult.data?.id : null, // Store API ID if available
      synced: apiResult.success // Track sync status
    };

    console.log('🆕 New task object created:', newTask);

    const updatedTasks = [newTask, ...tasks];
    console.log('📊 Updated tasks array length:', updatedTasks.length);
    
    // Update local state
    setTasks(updatedTasks);
    updateStats(updatedTasks);
    
    // Save to local storage
    await saveTasks(updatedTasks);
    
    console.log('✅ Task added and saved successfully:', newTask.id);
    
    // Show appropriate success message
    if (apiResult.success) {
      console.log('🌐 Task synced with server');
    } else {
      console.log('💾 Task saved locally (API unavailable)');
    }
    
    return newTask;
    
  } catch (error) {
    console.error('💥 Error in addTask:', error);
    Alert.alert('Error', `Failed to add task: ${error.message}`);
    return null;
  }
}, [tasks, saveTasks, updateStats]);
  // Toggle task completion
  const toggleTask = useCallback(async (taskId) => {
    const updatedTasks = tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    setTasks(updatedTasks);
    updateStats(updatedTasks);
    await saveTasks(updatedTasks);
  }, [tasks, saveTasks, updateStats]);

  // Delete task
  const deleteTask = useCallback(async (taskId) => {
    const updatedTasks = tasks.filter(task => task.id !== taskId);
    setTasks(updatedTasks);
    updateStats(updatedTasks);
    await saveTasks(updatedTasks);
  }, [tasks, saveTasks, updateStats]);

  

const handleDeepLink_ios = useCallback(async (url) => {
  console.log('🔗 Deep link received:', url);
  setLastIntentReceived(url);

  if (!url || !url.includes('rishtodo://')) {
    console.log('❌ URL does not match app scheme or is null');
    return;
  }

  try {
    console.log('🔍 Processing deep link URL:', url);
    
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
        console.log('➕ Adding task via Siri intent...');
        const newTask = await addTask(taskDescription, dueDate);
        
        if (newTask) {
          console.log('✅ Task added successfully via Siri:', newTask);
          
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
    console.error('💥 Error processing deep link:', error);
    Alert.alert('Error', `Failed to process Siri request: ${error.message}`);
  }
}, [addTask]);


const handleDeepLink_android = useCallback(async (url) => {
  //console.log('🔗 Deep link Android received:', url);
  setLastIntentReceived(url);

  if (!url || !url.includes('rishtodo://')) {
    console.log('❌ URL does not match app scheme or is null');
    return;
  }

  
}, []);


// Add this helper function to manually parse query parameters
const parseQueryParam = (queryString, paramName) => {
  if (!queryString) return null;
  
  try {
    // Split by & to get individual parameters
    const params = queryString.split('&');
    
    for (const param of params) {
      const [key, value] = param.split('=');
      if (key === paramName && value) {
        // Decode URL-encoded value
        return decodeURIComponent(value);
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing query param:', error);
    return null;
  }
};

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTasks();
    setRefreshing(false);
  }, [loadTasks]);


// Add this combined function before useEffect
const handleDeepLink = useCallback(async (url) => {
  if (Platform.OS === 'ios') {
    handleDeepLink_ios(url);
  } else {
    handleDeepLink_android(url);
  }
}, [handleDeepLink_ios, handleDeepLink_android]);



// Move this outside useEffect or to a separate hook
const setupErrorHandling = useCallback(() => {
  const originalHandler = global.ErrorUtils?.setGlobalHandler;
  if (originalHandler) {
    global.ErrorUtils.setGlobalHandler((error, isFatal) => {
      console.error('🚨 Global error:', error);
      if (originalHandler) originalHandler(error, isFatal);
    });
  }
}, []);


  // Setup deep link handling
// Also update your useEffect to add better error handling
useEffect(() => {
  //console.log('🚀 App initialized - Setting up Intent handling');


const handleUnhandledRejection = (event) => {
    console.error('🚨 Unhandled promise rejection:', event.reason);
  };

   // Add promise rejection handler if available
  if (global.addEventListener) {
    global.addEventListener('unhandledrejection', handleUnhandledRejection);
  }

setupErrorHandling();
  // Load existing tasks
  loadTasks();

  // Handle incoming deep links when app is running
  const subscription = Linking.addEventListener('url', (event) => {
    console.log('📱 App received URL event:', event);
    if (event && event.url) {
      if (Platform.OS === 'ios') {
        handleDeepLink_ios(event.url);
      } else {
        handleDeepLink_android(event.url);
      }
    }
  });

  // Check if app was opened via deep link (cold start)
  Linking.getInitialURL()
    .then((url) => {
      if (url) {
        // Add a small delay to ensure app is fully loaded
        setTimeout(() => {
        //console.log('🎯 App opened with initial URL:', url);
        if (Platform.OS === 'ios') {
          handleDeepLink_ios(url);
        } else {
          handleDeepLink_android(url);
        }
      }, 500);
      } else {
        //console.log('📱 App opened without URL (normal launch)');
      }
    })
    .catch((error) => {
      console.error('❌ Error getting initial URL:', error);
    });

  return () => {
    //console.log('🧹 Cleaning up URL listener');
    if (global.removeEventListener) {
      global.removeEventListener('unhandledrejection', handleUnhandledRejection);
    }
    subscription?.remove();
  };
}, []);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading tasks...</Text>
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

AppRegistry.registerComponent('main', () => App);