# Monofy / HubCash: piloto sem cobrança

Pacote de demonstração: R$ 19,90 por 10 créditos; geração completa 10 créditos. ADM, guia/chat e NERD não têm débito. É uma demonstração, não uma oferta ativa.

Em produção deixe MONOFY_PAID_ENABLED ausente ou false. Mesmo com chaves de produção existentes, este estado nunca chama HubCash nem altera saldo. No ADM: Conta Monofy → Ver pacote de créditos → Simular compra. Este teste é local ao Monofy: não aciona sequer a API externa nem escreve o saldo. Não usar um cartão real. Para homologação real separada, só usar app/conta sandbox verificados, configurar secrets exclusivos de sandbox e conferir a confirmação do provedor.

Antes de qualquer ativação real: revisar as regras de reembolso; aplicar migration no Supabase correto (nunca no Observatório); registrar os IDs precisos do app Monofy e da conta UWY nas variáveis privadas MONOFY_HUBCASH_APP_ID e MONOFY_HUBCASH_ACCOUNT_ID; apontar o webhook do app já registrado para https://monofy.uwy.app/api/monofy-credits?action=webhook e verificar assinatura/consulta pelo mesmo app; testar cancelamento, webhook atrasado, tentativa duplicada e retorno do Mercado Pago. Definir MONOFY_PACKAGE_BRL_CENTS, MONOFY_PACKAGE_CREDITS e MONOFY_COMPLETE_CREDITS no ambiente autorizado antes de ativar. Os segredos de HubCash nunca devem ir para o navegador nem para o repositório.

A primeira fase usa o Checkout Pro hospedado (Pix/cartão/boleto conforme oferta do Mercado Pago). Pix QR/copia-e-cola dentro do Monofy não está implementado nesta branch. Sem comprovação de entrega confirmada ao navegador em caso de desconexão posterior ao débito, continuar validando antes de produção paga. Enquanto a autorização de cobrança não for expressa, não ativar.
