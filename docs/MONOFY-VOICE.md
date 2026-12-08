# Modo de estudo por voz da Uí

A conversa é por turnos. O microfone é opcional, depende do navegador e é ativado somente com ação da pessoa. A transcrição pode ser revisada antes do envio. O texto da sessão vai ao Gemini; com áudio de saída ligado, somente o texto da resposta segue à ElevenLabs. O aplicativo não grava clipes do microfone e não salva o histórico dessa sessão de voz nem altera o editor. O reconhecimento do navegador pode usar o serviço remoto daquele navegador.

O áudio é opcional. Em produção, configure `MONOFY_ELEVENLABS_API_KEY` como segredo exclusivo do servidor (nunca no front-end). O modelo padrão é `eleven_v4` pela API Text to Dialogue, com a voz Nandinha `2X9Z76WMMBAwEqPIZQjd`; a conta e a chave precisam ter acesso. A variável opcional `MONOFY_ELEVENLABS_MODEL` permite selecionar um modelo da lista em `api/monofy-voice.mjs`. Sem chave, a resposta por texto permanece disponível para quem já pode usar a IA compartilhada. O endpoint não muda a elegibilidade de contas nem os limites de uso. Interromper não desfaz consumo já feito por um provedor externo.

Teste: `node --test tests/monofy-voice.test.mjs` (sem serviços reais). Para integração Vercel, recomenda-se maxDuration de 60 segundos para `api/monofy-voice.mjs`.
