import { NativeModules, Platform } from 'react-native';

const { IntentDonor } = NativeModules;

export function donateAddTask(taskDescription, dueDate) {
  console.log('donateAddTask called with:', taskDescription, dueDate);
  console.log('returning w/o doing anything';
    return;
  if (Platform.OS === 'ios' && IntentDonor) {
    // Ensure dueDateSeconds is never null - use current time as fallback
    const dueDateSeconds = dueDate ? Math.floor(dueDate.getTime() / 1000) : Math.floor(Date.now() / 1000);
    
    // Ensure taskDescription is never null/undefined
    const safeTaskDescription = taskDescription || "New Task";
    
    IntentDonor.donateAddTaskIntent(safeTaskDescription, dueDateSeconds);
  }
}