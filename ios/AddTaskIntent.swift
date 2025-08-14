//
//  AddTaskIntent.swift
//  rishtodo
//
//  Created by kshitij  pandey on 12/08/25.
//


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
    static var title: LocalizedStringResource = "Add Task to Rishtodo APP"
    static var description = IntentDescription("Add a task to your Rishtodo app.")
    
  // This is required for App Intents to work properly
      static var openAppWhenRun: Bool = true
  
  static var parameterSummary: some ParameterSummary {
          Summary("Add task \(\.$taskDescription)")  // Use \.$taskDescription instead of \.taskDescription
      }
  
  @Parameter(title: "Task Description")
    var taskDescription: String
    
    func perform() async throws -> some IntentResult  & ProvidesDialog {
        NSLog("🎤🎤🎤 SIRI INTENT STARTED 🎤🎤🎤")
        NSLog("📝 Task Description: '\(taskDescription)'")
      NSLog("🔍 App bundle ID: \(Bundle.main.bundleIdentifier ?? "unknown")")
      NSLog("🔍 Available URL schemes: \(Bundle.main.infoDictionary?["CFBundleURLTypes"] as? [[String: Any]] ?? [])")
        
        // Validate input
        let trimmedDescription = taskDescription.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedDescription.isEmpty else {
            NSLog("❌ Empty task description")
            throw $taskDescription.needsValueError("Please provide a task description.")
        }
        
      let deepLinkURL = createDeepLink(task: trimmedDescription)
      NSLog("deepLinkURL '\(deepLinkURL)'")

      //Check if the app can handle this URL
      let canOpen =  UIApplication.shared.canOpenURL(deepLinkURL)
      NSLog("📱 Can open URL: \(canOpen)")

      
      
      // Open the app with deep link
     await openApp(with: deepLinkURL)
      NSLog("ok dokie ")
      return .result(dialog: "Task '\(trimmedDescription)' has been added to RishTodo")
      
      
      
      
      
      
      
      
      
      
      
      
      
      
//      // Create URL with proper encoding
//        guard let encodedDescription = trimmedDescription.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) else {
//            NSLog("❌ Failed to encode description")
//            throw $taskDescription.needsValueError("Invalid characters in task description.")
//        }
//        
//        let urlString = "rishtodo://addtask?description=\(encodedDescription)"
//        NSLog("🔗 Created URL: \(urlString)")
//        
//        guard let url = URL(string: urlString) else {
//            NSLog("❌ Failed to create URL object")
//            throw $taskDescription.needsValueError("Failed to create valid URL.")
//        }
//        
//        //Check if the app can handle this URL
//        let canOpen =  UIApplication.shared.canOpenURL(url)
//        NSLog("📱 Can open URL: \(canOpen)")
//      
//      
//      await MainActor.run {
//                      UIApplication.shared.open(url)
//                  }
//      
//      
//      return .result(
//                  dialog: IntentDialog("I've added '\(taskName)' to your RishTodo list, due \(dueDateString)")
//              ) {
//                  TaskSnippetView(taskName: taskName, dueDate: dueDateString)
//              }
      
      
// my code
//      await UIApplication.shared.open(URL(string: "rishtodo://addtask?description=hehehaha")!)
  //           return .result(dialog: "Opening the URL")
      
      
      // Return a result that includes opening the app
    //      return .result(value: "Added '\(trimmedDescription)' to Rishtodo!")
      
      
      
      
//          return .result(
//              value: "Added '\(trimmedDescription)' to Rishtodo!",
//              opensIntent: url
//          )
      
      
        // Check if the app can handle this URL
//        let canOpen =  UIApplication.shared.canOpenURL(url)
//        NSLog("📱 Can open URL: \(canOpen)")
//        
//        if !canOpen {
//            NSLog("❌ iOS reports app cannot handle URL scheme")
//            throw $taskDescription.needsValueError("Rishtodo app is not properly installed or configured.")
//        }
//        
//        // Attempt to open the app
//        NSLog("🚀 Attempting to open app...")
//        
//      // In your intent, also log what canOpenURL returns for a simple test
//      let testUrl = URL(string: "rishtodo://test")!
//      let canOpenTest =  UIApplication.shared.canOpenURL(testUrl)
//      NSLog("🧪 Can open test URL: \(canOpenTest)")
//      
//      
//        let openOptions: [UIApplication.OpenExternalURLOptionsKey: Any] = [
//            .universalLinksOnly: false
//        ]
//        
//        let opened = await UIApplication.shared.open(url, options: openOptions)
//        NSLog("📱 Open result: \(opened)")
//        
//        if opened {
//            NSLog("✅ Successfully opened app!")
//            return .result(value: "Added '\(trimmedDescription)' to Rishtodo!")
//        } else {
//            NSLog("❌ Failed to open app despite canOpenURL returning true")
//            throw $taskDescription.needsValueError("Unable to open Rishtodo app. Please make sure it's running.")
//        }
    }
  
  
  
  private func createDeepLink(task: String) -> URL {
      var components = URLComponents()
      components.scheme = "rishtodo"
      components.host = "addtask"
      
      var queryItems: [URLQueryItem] = []
      queryItems.append(URLQueryItem(name: "task", value: task))
      
//      if let dueDate = dueDate {
//          let formatter = ISO8601DateFormatter()
//          queryItems.append(URLQueryItem(name: "dueDate", value: formatter.string(from: dueDate)))
//      }
//      
      components.queryItems = queryItems
      
      return components.url ?? URL(string: "rishtodo://addtask")!
  }
  
  
  @MainActor
      private func openApp(with url: URL) async {
        let options: [UIApplication.OpenExternalURLOptionsKey: Any] = [:]
        await UIApplication.shared.open(url, options: options)
      }
}



//// Snippet view for Siri
//struct TaskSnippetView: View {
//    let taskName: String
//    let dueDate: String
//    
//    var body: some View {
//        VStack(alignment: .leading, spacing: 8) {
//            HStack {
//                Image(systemName: "checkmark.circle")
//                    .foregroundColor(.blue)
//                Text("Task Added")
//                    .font(.headline)
//            }
//            
//            Text(taskName)
//                .font(.body)
//                .fontWeight(.medium)
//            
//            Text("Due: \(dueDate)")
//                .font(.caption)
//                .foregroundColor(.secondary)
//        }
//        .padding()
//    }
//}
//
