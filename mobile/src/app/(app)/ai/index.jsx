import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  TextInput, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { AiApi } from '@/api/endpoints';
import { AppHeader } from '@/components/ui/AppHeader';
import { PriceMarquee } from '@/components/ui/PriceMarquee';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: "Hello! I am your AgriSmart AI Assistant. How can I help you with your farming today?",
};

export default function AiChat() {
  const { colors, typography, shadows } = useTheme();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef(null);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { id: `user-${Date.now()}`, role: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await AiApi.chat(text, {});
      const reply = res?.data?.data?.message || res?.data?.message || 'I could not process that request. Please try again.';
      setMessages(prev => [...prev, { id: `ai-${Date.now()}`, role: 'assistant', text: reply }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: '⚠️ Sorry, I encountered an error. Please check your connection and try again.',
        isError: true,
      }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading]);

  const renderMessage = ({ item }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
        {!isUser && (
          <View style={[styles.avatar, { backgroundColor: '#1B2C21', borderColor: '#2E4C38', borderWidth: 1 }]}>
            <MaterialCommunityIcons name="robot-outline" size={16} color="#E8F5E9" />
          </View>
        )}
        <View
          style={[
            styles.bubble,
            isUser
              ? { backgroundColor: '#2E4C38', borderBottomRightRadius: 4 }
              : { backgroundColor: '#131F17', borderBottomLeftRadius: 4 },
            item.isError && { borderColor: colors.semantic.error + '60', borderWidth: 1 },
          ]}
        >
          <Text style={[typography.body, { color: isUser ? '#FFF' : '#E8F5E9', lineHeight: 22 }]}>
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <AppHeader />
      <PriceMarquee />

      {/* AI Assistant Title Header inside chat */}
      <View style={[styles.titleHeader, { borderBottomColor: colors.border }]}>
        <View style={[styles.avatar, { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1B2C21', borderColor: '#2E4C38', borderWidth: 1, marginRight: 16 }]}>
          <MaterialCommunityIcons name="robot-outline" size={24} color="#4CAF50" />
        </View>
        <View>
          <Text style={[typography.h2, { color: colors.text.primary, fontWeight: 'bold' }]}>AgriSmart AI Assistant</Text>
          <Text style={[typography.caption, { color: colors.text.secondary }]}>Powered by Gemini AI</Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
      />

      {/* Typing indicator */}
      {loading && (
        <View style={[styles.typingRow]}>
          <View style={[styles.avatar, { backgroundColor: '#1B2C21', borderColor: '#2E4C38', borderWidth: 1 }]}>
            <MaterialCommunityIcons name="robot-outline" size={16} color="#E8F5E9" />
          </View>
          <View style={[styles.typingBubble, { backgroundColor: '#131F17' }]}>
            <ActivityIndicator size="small" color="#4CAF50" />
            <Text style={[typography.caption, { color: '#E8F5E9', marginLeft: 8 }]}>Thinking...</Text>
          </View>
        </View>
      )}

      {/* Input Bar */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.inputBarWrapper, { borderTopColor: colors.border }]}>
          <View style={[styles.inputContainer, { backgroundColor: '#1A231E' }]}>
            <TextInput
              style={[styles.textInput, typography.body, { color: colors.text.primary }]}
              placeholder="Ask me anything about farming, crops, weather..."
              placeholderTextColor={colors.text.secondary}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={1000}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              editable={!loading}
            />
            <TouchableOpacity
              style={[styles.sendBtn, { backgroundColor: '#4CAF50' }]}
              onPress={sendMessage}
              disabled={!input.trim() || loading}
            >
              <MaterialCommunityIcons name="send-outline" size={20} color="#1A231E" style={{ transform: [{ rotate: '-45deg' }], marginLeft: 2, marginBottom: 2 }} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  titleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  messageList: {
    padding: 16,
    paddingBottom: 8,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    maxWidth: '85%',
  },
  bubbleRowUser: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bubble: {
    padding: 16,
    borderRadius: 16,
    maxWidth: '100%',
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
  },
  inputBarWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    maxHeight: 100,
    paddingTop: 8,
    paddingBottom: 8,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    marginBottom: 4,
  },
});
