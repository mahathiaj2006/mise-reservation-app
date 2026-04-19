const { Server } = require('socket.io');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  io.on('connection', (socket) => {
    // Staff joins a date room to receive that day's updates
    socket.on('join:date', (date) => socket.join(`date:${date}`));
    socket.on('leave:date', (date) => socket.leave(`date:${date}`));

    // Guest joins a reservation room for live status on confirmation page
    socket.on('join:reservation', (id) => socket.join(`reservation:${id}`));
  });
}

function getIO() {
  if (!io) throw new Error('Socket.io not initialised');
  return io;
}

module.exports = { initSocket, getIO };
