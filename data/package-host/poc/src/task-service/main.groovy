import groovy.json.JsonOutput
import groovy.json.JsonSlurper
import java.time.Instant
import java.util.UUID
import org.slf4j.Logger

Map handle(Map request, File workspace, Logger log) {
  String method = String.valueOf(request.method ?: "GET")
  String path = String.valueOf(request.path ?: "/")
  File tasksDir = new File(workspace, "tasks")
  tasksDir.mkdirs()

  if (method == "GET" && path == "/") {
    return respond(200, [
      service: "task-service",
      endpoints: ["POST /tasks", "GET /tasks", "GET /tasks/{id}", "DELETE /tasks/{id}"]
    ])
  }

  if (method == "POST" && path == "/tasks") {
    def input = [:]
    try {
      if (request.body) input = new JsonSlurper().parseText(String.valueOf(request.body))
    } catch (Exception error) {
      return respond(400, [error: "invalid JSON body: " + error.message])
    }
    String name = input.name ? String.valueOf(input.name) : "dummy-task"
    long durationMs = 3000L
    try {
      if (input.durationMs != null) durationMs = Long.parseLong(String.valueOf(input.durationMs))
    } catch (Exception ignored) {
      durationMs = 3000L
    }
    if (durationMs < 200L) durationMs = 200L
    if (durationMs > 60000L) durationMs = 60000L

    String id = UUID.randomUUID().toString()
    long now = System.currentTimeMillis()
    def task = [
      id: id,
      name: name,
      status: "RUNNING",
      progress: 0,
      durationMs: durationMs,
      createdAt: Instant.ofEpochMilli(now).toString(),
      updatedAt: Instant.ofEpochMilli(now).toString()
    ]
    new File(tasksDir, id + ".json").text = JsonOutput.prettyPrint(JsonOutput.toJson(task))
    log.info("created task " + id + " name=" + name + " durationMs=" + durationMs)
    return respond(201, task)
  }

  if (method == "GET" && path == "/tasks") {
    def tasks = (tasksDir.listFiles() ?: [])
      .findAll { it.isFile() && it.name.endsWith(".json") }
      .collect { File file ->
        try {
          return new JsonSlurper().parseText(file.text)
        } catch (Exception ignored) {
          return null
        }
      }
      .findAll { it != null }
    tasks.each { updateTask(it, tasksDir) }
    tasks.sort { left, right -> String.valueOf(right.createdAt) <=> String.valueOf(left.createdAt) }
    return respond(200, [tasks: tasks])
  }

  if (method == "GET" && path.startsWith("/tasks/")) {
    String id = path.substring("/tasks/".length())
    if (id.contains("/") || id.contains("..")) {
      return respond(400, [error: "invalid task id"])
    }
    File file = new File(tasksDir, id + ".json")
    if (!file.exists()) return respond(404, [error: "task not found", id: id])
    def task = new JsonSlurper().parseText(file.text)
    updateTask(task, tasksDir)
    return respond(200, task)
  }

  if (method == "DELETE" && path.startsWith("/tasks/")) {
    String id = path.substring("/tasks/".length())
    File file = new File(tasksDir, id + ".json")
    if (!file.exists()) return respond(404, [error: "task not found", id: id])
    file.delete()
    log.info("deleted task " + id)
    return respond(200, [deleted: true, id: id])
  }

  return respond(404, [error: "not found", method: method, path: path])
}

void updateTask(def task, File tasksDir) {
  long now = System.currentTimeMillis()
  long created = Instant.parse(String.valueOf(task.createdAt)).toEpochMilli()
  long duration = Long.parseLong(String.valueOf(task.durationMs))
  long elapsed = Math.max(0L, now - created)
  if (elapsed >= duration) {
    task.status = "COMPLETED"
    task.progress = 100
    if (!task.completedAt) {
      task.completedAt = Instant.ofEpochMilli(created + duration).toString()
      File file = new File(tasksDir, String.valueOf(task.id) + ".json")
      file.text = JsonOutput.prettyPrint(JsonOutput.toJson(task))
    }
  } else {
    task.status = "RUNNING"
    task.progress = (int) Math.min(99L, Math.floor((elapsed * 100.0d) / duration))
  }
  task.updatedAt = Instant.ofEpochMilli(now).toString()
}

Map respond(int status, Object body) {
  return [
    status: status,
    headers: ["Content-Type": "application/json"],
    body: body
  ]
}
