import React, { useState, useEffect, useContext, useRef } from 'react';
import api from '../api/api';
import { AuthContext } from '../context/AuthContext';
import { Send, Phone, User, Clock, Check, CheckCheck, Loader2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const Inbox = () => {
  const { user } = useContext(AuthContext);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchChats();
    // Poll for new chats/messages every 10 seconds
    const interval = setInterval(fetchChats, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedChat) {
      fetchMessages(selectedChat._id);
    }
  }, [selectedChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChats = async () => {
    try {
      const res = await api.get('/chats');
      setChats(res.data);
      setLoadingChats(false);
    } catch (err) {
      console.error('Error fetching chats', err);
      setLoadingChats(false);
    }
  };

  const fetchMessages = async (contactId) => {
    setLoadingMessages(true);
    try {
      const res = await api.get(`/chats/${contactId}/messages`);
      setMessages(res.data);
    } catch (err) {
      console.error('Error fetching messages', err);
      toast.error('Failed to load messages');
    }
    setLoadingMessages(false);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    setSendingMessage(true);
    try {
      const res = await api.post(`/chats/${selectedChat._id}/messages`, 
        { message: newMessage }
      );
      
      setMessages([...messages, res.data.message]);
      setNewMessage('');
      fetchChats(); // Refresh chat list to update latest message preview
    } catch (err) {
      console.error('Error sending message', err);
      toast.error(err.response?.data?.msg || 'Failed to send message');
    }
    setSendingMessage(false);
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex gap-6">
      
      {/* Left Sidebar - Chat List */}
      <div className="w-1/3 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
        <div className="p-6 border-b border-slate-100 bg-slate-50">
          <h2 className="text-xl font-bold text-slate-800">Inbox</h2>
          <p className="text-sm text-slate-500 mt-1">Manage customer conversations</p>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {loadingChats ? (
            <div className="flex justify-center items-center h-full">
              <Loader2 className="animate-spin text-emerald-500" />
            </div>
          ) : chats.length === 0 ? (
            <div className="text-center p-8 text-slate-400">
              <MessageSquare className="mx-auto mb-3 opacity-20" size={48} />
              <p>No active conversations</p>
            </div>
          ) : (
            chats.map((chat) => (
              <div 
                key={chat._id}
                onClick={() => setSelectedChat(chat)}
                className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                  selectedChat?._id === chat._id ? 'bg-emerald-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-semibold text-slate-800 truncate pr-2">{chat.name}</h3>
                  {chat.latestMessage && (
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {formatTime(chat.latestMessage.sentAt)}
                    </span>
                  )}
                </div>
                <div className="flex items-center text-sm text-slate-500">
                  <Phone size={12} className="mr-1.5" />
                  <span className="truncate">{chat.phone}</span>
                </div>
                {chat.latestMessage && (
                  <p className="text-xs text-slate-400 mt-2 truncate">
                    {chat.latestMessage.direction === 'outgoing' && (
                      <span className="mr-1">You:</span>
                    )}
                    {chat.latestMessage.message}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Area - Chat Window */}
      <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center mr-4">
                  <User className="text-emerald-600" size={20} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-800">{selectedChat.name}</h2>
                  <p className="text-xs text-slate-500">{selectedChat.phone}</p>
                </div>
              </div>
              {selectedChat.category && (
                <span className="px-3 py-1 bg-slate-200 text-slate-600 text-xs font-bold rounded-full">
                  {selectedChat.category}
                </span>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
              {loadingMessages ? (
                <div className="flex justify-center items-center h-full">
                  <Loader2 className="animate-spin text-emerald-500" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center h-full flex flex-col justify-center text-slate-400">
                  <p>No messages yet.</p>
                  <p className="text-sm mt-1">Send a message to start the conversation.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg, index) => {
                    const isOut = msg.direction === 'outgoing';
                    return (
                      <div key={index} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                        <div 
                          className={`max-w-[70%] rounded-2xl px-5 py-3 ${
                            isOut 
                              ? 'bg-emerald-600 text-white rounded-tr-sm shadow-sm' 
                              : 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm shadow-sm'
                          }`}
                        >
                          <p className="text-sm">{msg.message}</p>
                          <div className={`flex justify-end items-center mt-2 space-x-1 ${isOut ? 'text-emerald-200' : 'text-slate-400'}`}>
                            <span className="text-[10px]">
                              {formatTime(msg.sentAt)}
                            </span>
                            {isOut && (
                              <span className="ml-1">
                                {msg.status === 'sent' && <Check size={12} className="text-emerald-300" />}
                                {msg.status === 'delivered' && <CheckCheck size={12} className="text-emerald-300" />}
                                {msg.status === 'read' && <CheckCheck size={12} className="text-sky-300" />}
                                {msg.status === 'failed' && <XCircle size={12} className="text-rose-300" />}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-slate-100">
              <form onSubmit={handleSendMessage} className="flex gap-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  disabled={sendingMessage}
                />
                <button
                  type="submit"
                  disabled={sendingMessage || !newMessage.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-xl disabled:opacity-50 transition-colors flex items-center justify-center w-12 h-12"
                >
                  {sendingMessage ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
              <MessageSquare size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-600 mb-2">Your Messages</h3>
            <p className="text-center max-w-sm">
              Select a conversation from the sidebar to start chatting with your customers.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// Need to import MessageSquare since it was used in empty states
import { MessageSquare } from 'lucide-react';

export default Inbox;
