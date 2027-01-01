// Подключение аккаунтов и синхронизации (Supabase).
// Оба значения берутся в Supabase: Project Settings → API.
// Сюда ставится только ПУБЛИЧНЫЙ ключ (publishable / anon). Секретный ключ (secret / service_role) сюда нельзя.
// Пока поля пустые, приложение работает как раньше — без аккаунтов, всё на устройстве.
window.CHITALNYA = {
  supabaseUrl: '',
  supabaseKey: '',
};
