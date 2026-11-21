package in.blackship.app.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import in.blackship.app.ui.screens.ChatMessageItem
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class ChatViewModel : ViewModel() {
    private val _messages = MutableStateFlow<List<ChatMessageItem>>(emptyList())
    val messages: StateFlow<List<ChatMessageItem>> = _messages.asStateFlow()

    init {
        _messages.value = listOf(
            ChatMessageItem("1", "Rahul", "Hey! I booked an Uber XL from Datta Mandir road.", "09:05 AM", false),
            ChatMessageItem("2", "You", "Great! I'm standing near the pharmacy at Wakad bridge.", "09:07 AM", true),
            ChatMessageItem("3", "Rahul", "Driver accepted: MH12-AB-3421 (White Ertiga). Arriving in 4 mins.", "09:10 AM", false)
        )
    }

    fun sendMessage(text: String) {
        if (text.isBlank()) return
        val newMsg = ChatMessageItem(
            id = "msg_${System.currentTimeMillis()}",
            senderName = "You",
            text = text,
            time = "Now",
            isFromMe = true
        )
        _messages.value = _messages.value + newMsg
    }
}
