// Holds the Socket.IO server once it is started, so any file can push live events.
//   emitToUser(5, 'message:new', {...})   -> every phone where user 5 is logged in
// Each connected phone joins a "room" named user:<id> (see socket/index.js).
let io = null;
const onlineCount = new Map(); // user_id -> number of open connections (phones / tabs)

function setIO(server) {
  io = server;
}

function userRoom(userId) {
  return `user:${userId}`;
}

function emitToUser(userId, event, data) {
  if (io) io.to(userRoom(userId)).emit(event, data);
}

// Closes every live connection of a user (used when an admin blocks them).
function disconnectUser(userId) {
  if (io) io.in(userRoom(userId)).disconnectSockets(true);
}

function isOnline(userId) {
  return (onlineCount.get(userId) || 0) > 0;
}

// Returns true when the user just came online (first connection).
function addConnection(userId) {
  const count = (onlineCount.get(userId) || 0) + 1;
  onlineCount.set(userId, count);
  return count === 1;
}

// Returns true when the user just went offline (last connection closed).
function removeConnection(userId) {
  const count = (onlineCount.get(userId) || 1) - 1;
  if (count <= 0) {
    onlineCount.delete(userId);
    return true;
  }
  onlineCount.set(userId, count);
  return false;
}

module.exports = { setIO, userRoom, emitToUser, disconnectUser, isOnline, addConnection, removeConnection };
