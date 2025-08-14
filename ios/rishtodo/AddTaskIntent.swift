//import AppIntents
//
//@available(iOS 16.0, *)
//struct AddTaskIntent: AppIntent {
//
//    static var title: LocalizedStringResource = "Add Task to mpApp"
//    static var description = IntentDescription("Add a task to your mpApp task list.")
//
//    @Parameter(title: "Task Description")
//    var taskDescription: String
//
//   // @Parameter(title: "Due Date")
////    var dueDate: Date?
//
//    func perform() async throws -> some IntentResult {
//        // Here you could send a notification or event to JS
//        // For demo, we just return success
//        return .result(value: "Added task '\(taskDescription)'")
//    }
//}
import AppIntents
import UIKit

@available(iOS 16.0, *)
struct AddTaskIntent: AppIntent {

  static var title: LocalizedStringResource = "Add Task to Rishtodo"
    
    static var description = IntentDescription("Add a new task to your Rishtodo list using Siri.")
    
    @Parameter(title: "Task Description")
    var taskDescription: String
    
    // Simple iOS 16.0 compatible implementation
    func perform() async throws -> some IntentResult {
      print("🎤 Siri Intent Started")
      print("📝 Task Description: '\(taskDescription)'")
        // Validate input
        guard !taskDescription.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw $taskDescription.needsValueError("Please provide a task description.")
        }
        print ("ok till here ")
        // Create URL with current date as due date
        let dueDate = Date(timeIntervalSinceNow: 24 * 60 * 60) // Tomorrow
        let dateFormatter = ISO8601DateFormatter()
        let dueDateString = dateFormatter.string(from: dueDate)
        
        // Create properly encoded URL
        let encodedDescription = taskDescription.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
        let encodedDueDate = dueDateString.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
        
        let urlString = "rishtodo://addtask?description=\(encodedDescription)&dueDate=\(encodedDueDate)"
        
        // Log for debugging
        print("🎤 Siri Intent: Opening app with URL: \(urlString)")
        
        // Open the app
        if let url = URL(string: urlString) {
            let opened = await UIApplication.shared.open(url)
            if opened {
                return .result(value: "Added '\(taskDescription)' to your Rishtodo list!")
            }
        }
        
        // If we get here, something went wrong
        throw $taskDescription.needsValueError("Failed to open Rishtodo app.")
    }
}
