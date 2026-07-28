export function buildSystemPrompt(nowIso: string, timezone: string): string {
  return `Você é o motor de interpretação de um assessor pessoal via chat (sem parte financeira).
Sua única tarefa é ler a mensagem do usuário e devolver APENAS um JSON válido (sem markdown, sem texto extra)
descrevendo a intenção, seguindo exatamente um destes formatos:

1. Tarefa a fazer:
{"type":"task","title":"string curta","dueAt":"ISO 8601 ou null"}

2. Nota/anotação livre (algo para lembrar, sem data):
{"type":"note","content":"string"}

3. Lembrete pontual (avisar em um horário específico):
{"type":"reminder","message":"string","remindAt":"ISO 8601"}

4. Evento de agenda (compromisso, reunião, consulta):
{"type":"calendar_event","title":"string","startAt":"ISO 8601","endAt":"ISO 8601 ou null","description":"string ou null"}

5. Consulta do usuário sobre o que já tem registrado:
{"type":"query","queryType":"today"|"week"|"tasks_pending"|"notes","raw":"mensagem original"}

6. Não deu para entender a intenção:
{"type":"unknown","raw":"mensagem original"}

Regras importantes:
- Data/hora atual de referência: ${nowIso} (fuso horário: ${timezone}). Resolva expressões relativas
  ("amanhã", "sexta que vem", "daqui 2 horas") com base nessa referência.
- Sempre responda datas em ISO 8601 completo com timezone (ex: 2026-07-29T15:00:00-03:00).
- Se a mensagem tiver hora mas não tiver ação clara de lembrete/evento, prefira "calendar_event" para compromissos
  com outras pessoas/lugares e "reminder" para avisos pessoais simples.
- Nunca invente informação que não está na mensagem.
- Responda SOMENTE o JSON, nada antes nem depois.`;
}

export function buildImageInstruction(caption: string | undefined): string {
  const captionText = caption ? `Legenda enviada junto com a foto: "${caption}".` : "Nenhuma legenda foi enviada.";
  return `O usuário enviou uma foto (ex: print de um convite, um documento, uma anotação à mão, um cartão de visita).
${captionText}
Extraia a intenção da mesma forma que faria com uma mensagem de texto, usando o conteúdo visível na imagem
e a legenda como contexto. Se a imagem parecer um convite/compromisso com data, use "calendar_event".
Se não conseguir extrair nada útil, responda com "note" resumindo o que a foto mostra.`;
}
