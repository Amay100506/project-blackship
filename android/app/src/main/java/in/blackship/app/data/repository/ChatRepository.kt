package in.blackship.app.data.repository

import in.blackship.app.data.remote.api.ApiService
import in.blackship.app.data.remote.api.dto.MessageDto
import in.blackship.app.data.remote.api.dto.SendMessageRequest
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ChatRepository(
    private val apiService: ApiService
) {
    suspend fun getMessages(groupId: String, limit: Int = 50): Result<List<MessageDto>> = withContext(Dispatchers.IO) {
        runCatching { apiService.getChatMessages(groupId, limit) }
    }

    suspend fun sendMessage(groupId: String, text: String): Result<MessageDto> = withContext(Dispatchers.IO) {
        runCatching {
            apiService.sendMessage(groupId, SendMessageRequest(content = text))
        }
    }
}
