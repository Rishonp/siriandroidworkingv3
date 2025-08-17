//
//  AddTaskIntent.swift
//  rishtodo
//
//  Created by kshitij  pandey on 15/08/25.
//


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
    static var title: LocalizedStringResource = "Add Task to Rishtodo"
    static var description = IntentDescription("Add a task to your Rishtodo ")
      static var suggestedInvocationPhrase = "Add a task to Rishtodo"
    
  // This is required for App Intents to work properly
      static var openAppWhenRun: Bool = true
  
static var parameterSummary: some ParameterSummary {
    Summary {
        \.$taskDescription
        \.$dueDate
        \.$forWho
        \.$addToCal
    }
}


  
  @Parameter(title: "Task Description")
    var taskDescription: String

  @Parameter(title: "Due Date")
   var dueDate: Date?

@Parameter(title: "For Whom")
var forWho: String?

  @Parameter(title: "Add to Calendar?", default: false)
  var addToCal: Bool?
    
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

        let trimmedForWho = forWho?.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let forWhoValue = trimmedForWho, !forWhoValue.isEmpty else {
            NSLog("❌ Empty forWho")
            throw $forWho.needsValueError("Please specify for whom the task is. Say Self if it's for you.")
        }

        guard let dueDateValue = dueDate else {
            NSLog("❌ Missing due date")
            throw $dueDate.needsValueError("Please specify when this task is due.")
        }

  let whoLower = forWhoValue.lowercased()
    var addToCalValue = false
    if whoLower == "self" || whoLower == "myself" || whoLower == "me" {
        addToCalValue = addToCal ?? false
    }


        
      let deepLinkURL = createDeepLink(task: trimmedDescription , dueDate: dueDateValue, forWho: forWhoValue , addToCal: addToCalValue)
      NSLog("deepLinkURL '\(deepLinkURL)'")

      // //Check if the app can handle this URL
      // let canOpen =  await UIApplication.shared.canOpenURL(deepLinkURL)
      // NSLog("📱 Can open URL: \(canOpen)")

      
      
      // Open the app with deep link
     await openApp(with: deepLinkURL)
      NSLog("ok dokie ")
      return .result(dialog: "Task '\(trimmedDescription)' has been added to RishTodo")
      
    }
  


  private func createDeepLink(task: String , dueDate: Date , forWho: String , addToCal: Bool) -> URL {
      var components = URLComponents()
      components.scheme = "rishtodo"
      components.host = "addtask"
      
      var queryItems: [URLQueryItem] = []
      queryItems.append(URLQueryItem(name: "task", value: task))
    let formatter = ISO8601DateFormatter()
    queryItems.append(URLQueryItem(name: "dueDate", value: formatter.string(from: dueDate)))
    queryItems.append(URLQueryItem(name: "forWho", value: forWho))
    queryItems.append(URLQueryItem(name: "addToCal", value: addToCal ? "true" : "false"))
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
