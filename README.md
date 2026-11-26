<div align="center">

<img src="favicon.svg" width="72" alt="">

# Raio-X de um servidor

**Um servidor visto por dentro, em 3D: o ar entra frio pela frente, atravessa as peças e sai quente por trás. Cada peça tem a cor da sua temperatura, os cabos aparecem e dá para simular falhas e ver o servidor reagir.**

Série Raio-X · #2

[**▶ Testar agora**](https://sheila724.github.io/painel3Dservidor/) · [**▶ Abrir direto no tour**](https://sheila724.github.io/painel3Dservidor/#tour) · [Como funciona](#como-funciona) · [Ligar ao seu servidor](#ligar-ao-seu-servidor-de-verdade)

![HTML](https://img.shields.io/badge/HTML-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![SVG](https://img.shields.io/badge/SVG-FFB13B?logo=svg&logoColor=black)
![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-0-2ea44f)

<img src="docs/tour.gif" width="720" alt="Tour automático: a câmera passa pelos discos, ventoinhas, CPUs, cabos e fonte do servidor">

</div>

---

## Por que existe

Quem trabalha com infraestrutura ouve muito "o servidor está esquentando" ou "uma ventoinha parou", mas pouca gente já viu **o que acontece lá dentro** quando isso acontece. Este projeto mostra, de um jeito visual, como o ar circula num servidor, por que a posição de cada peça importa e como uma falha pequena se espalha pelo gabinete.

## O que tem

![Servidor em 3D com o fluxo de ar](docs/visao-geral.png)

- **Servidor 2U sem tampa, em 3D**: 4 discos com LED, backplane, parede de 4 ventoinhas, 2 CPUs com dissipador aletado, 8 pentes de memória, fonte, controladora (HBA) e placa de rede.
- **Fluxo de ar animado**: as partículas entram ciano pela frente e vão esquentando até sair laranja por trás. A quantidade e a velocidade seguem a rotação de cada ventoinha.
- **Cor pela temperatura**: cada peça vai de ciano a âmbar e vermelho conforme esquenta.
- **Cabos**: energia (fonte → placa-mãe, CPUs e backplane), SAS (backplane → controladora), ventoinhas, rede e cabo de força.
- **Girar, aproximar e explodir**: arraste para girar, use as vistas prontas (Diagonal, De cima, Frente) ou separe as peças com **Explodir peças**.
- **Passe o mouse** em qualquer peça ou cabo para ver o que ela faz e a leitura atual.
- **Estado do servidor, leituras, gráfico e eventos**: *Saudável*, *Atenção* ou *Crítico*; barras de temperatura, RPM das ventoinhas, SMART dos discos, entrada → saída de ar com ΔT, gráfico de temperaturas e log de eventos.

## Tour automático

O botão **Tour automático** faz a câmera passear sozinha pelo servidor, aproximando e destacando cada área com uma explicação que usa as leituras do momento. Roda em loop, e dá para pular entre as paradas com **‹ ›**.

| # | Parada | O que mostra |
|---|---|---|
| 1 | Visão geral | O caminho do ar, da frente para trás |
| 2 | Entrada de ar e discos | Os 4 discos e a temperatura de cada um |
| 3 | Backplane e cabos SAS | A placa atrás dos discos e os cabos até a controladora |
| 4 | Parede de ventoinhas | As 4 ventoinhas e as RPM ao vivo |
| 5 | CPUs e memória | Dissipadores e pentes alinhados ao fluxo de ar |
| 6 | Cabos de energia | Conectores de 24 pinos e EPS de 8 pinos |
| 7 | Fonte e saída de ar | Por que a fonte fica no fundo |
| 8 | Rede e controladora | Cabos de rede e a HBA |
| 9 | Peças separadas | Vista explodida de todos os componentes |

Abra o endereço com **`#tour`** no final para o tour começar sozinho, o que é útil para gravar vídeo ou deixar num telão.

![Tour aproximando a parede de ventoinhas](docs/tour-ventoinhas.png)

## Simular falha

![Servidor com a ventoinha 2 parada e a CPU 1 em throttling](docs/falha.png)

As falhas podem ser combinadas, e **Restaurar tudo** volta ao normal. A simulação roda 2× mais rápido que o tempo real.

| Falha | O que acontece |
|---|---|
| **Ventoinha 2 parou** | A faixa de ar dela quase para; a CPU 1 e o disco 2 esquentam e as outras ventoinhas aceleram para compensar. |
| **Pasta térmica seca** | A CPU 1 troca calor pior com o dissipador e fica bem mais quente que a CPU 2 com a mesma carga. |
| **Disco 3 degradando** | O disco esquenta e o SMART começa a contar setores realocados até indicar falha iminente. |
| **Entrada obstruída** | Poeira no filtro reduz o fluxo de ar de todas as ventoinhas, que vão ao limite de rotação. |
| **Carga máxima** | As CPUs vão a ~100 % de uso, a potência sobe e a temperatura de saída do ar aumenta. |

Quando uma CPU passa de 95 °C ela entra em **throttling** (reduz o clock para não queimar) e só sai abaixo de 84 °C.

### Faixas de alerta

| Leitura | Normal | Atenção | Crítico |
|---|---|---|---|
| CPU | abaixo de 70 °C | 70 a 88 °C | 88 °C ou mais, ou em throttling |
| Discos | abaixo de 45 °C | 45 a 55 °C | 55 °C ou mais, ou SMART em falha |
| Memória | abaixo de 70 °C | 70 a 85 °C | 85 °C ou mais |
| Fonte | abaixo de 60 °C | 60 a 75 °C | 75 °C ou mais |
| Placa de rede | abaixo de 65 °C | 65 a 80 °C | 80 °C ou mais |
| Ventoinhas | girando | acima de 8.600 RPM | parada (abaixo de 300 RPM) |
| ΔT do ar (saída − entrada) | abaixo de 15 °C | 15 a 22 °C | 22 °C ou mais |

As faixas ficam em `js/simulacao.js` (`FX`) e podem ser ajustadas.

## Como funciona

**3D sem biblioteca.** Não usa Three.js nem WebGL: um motor pequeno em JavaScript (`js/motor3d.js`) projeta pontos 3D numa câmera com perspectiva leve, decide quais faces de cada caixa estão de frente para a câmera e desenha tudo em SVG, do fundo para a frente. As faces de costas viram linhas tracejadas, o que dá o efeito de raio-X. Girar, aproximar e o tour são só mudanças nos ângulos, no zoom e no ponto de foco dessa câmera.

**Fluxo de ar.** Cada partícula segue um caminho em 3D pela faixa de uma ventoinha (frente → discos → ventoinha → CPU → fundo). A temperatura do ar é calculada em cada trecho a partir das peças por onde ela passa, e define a cor.

**Cabos.** Cada cabo é uma curva (Catmull-Rom) que passa por pontos de controle em 3D. A curva é dividida em pedaços que entram na mesma ordenação de profundidade das peças, então os cabos passam por trás e pela frente delas corretamente.

**Modelo térmico (modo demo).** A cada segundo simulado:
- as ventoinhas seguem uma curva pela CPU mais quente (de 3.000 a 9.500 RPM);
- o fluxo de ar de cada faixa depende da rotação da ventoinha e de a entrada estar obstruída;
- a temperatura de cada CPU tende a `entrada + potência × resistência térmica`, onde a resistência cai com mais fluxo de ar e sobe com pasta térmica seca;
- discos, memória, fonte, rede e ar de saída seguem fórmulas parecidas, com inércia.

As fórmulas são **aproximadas**: foram feitas para reagir de forma plausível às falhas, não para prever temperaturas reais.

## Ligar ao seu servidor de verdade

No topo de `js/app.js`, troque `CONFIG.demo` para `false`. A página passa a ler `GET /api/servidor` a cada 5 s, no mesmo domínio em que for servida (por exemplo, uma rota Flask). O desenho espera **2 CPUs, 4 ventoinhas e 4 discos**.

```json
{
  "entrada": 23.1, "saida": 31.4,
  "cpus": [{"temp": 54, "carga": 33, "throttling": false}, {"temp": 52, "carga": 30}],
  "ventoinhas": [5200, 5180, 5230, 5210],
  "discos": [{"temp": 33, "smart": "ok"}, {"temp": 34, "smart": "ok"}, {"temp": 33, "smart": "atencao"}, {"temp": 34, "smart": "ok"}],
  "memoria": 46, "rede": 44,
  "fonte": {"temp": 40, "watts": 240}
}
```

`smart` aceita `ok`, `atencao` ou `falha`; `carga` vai de 0 a 100.

De onde tirar cada valor num homelab:

| Dado | Fonte |
|---|---|
| Temperatura das CPUs e RPM das ventoinhas | `sensors -j` (lm-sensors) |
| Temperatura e saúde dos discos | `smartctl -j -a /dev/sdX` |
| Entrada, saída de ar e fonte (servidores com IPMI) | `ipmitool sdr` |
| Carga das CPUs | API do Proxmox: `/nodes/{node}/status` |
| Tudo junto | Zabbix, com os itens acima |

Em modo real, os botões de simular falha somem.

## Estrutura do projeto

```
painel3Dservidor/
├── index.html            estrutura da página
├── css/
│   └── style.css         visual (tema claro/escuro, chapa de raio-X, leituras, eventos)
├── js/
│   ├── motor3d.js        câmera, projeção e desenho das caixas em SVG
│   ├── simulacao.js      modelo térmico, falhas e faixas de alerta
│   └── app.js            peças, cabos, partículas, tour, leituras, gráfico e controles
├── favicon.svg           ícone (+ favicon.ico, favicon-32.png, apple-touch-icon.png)
└── docs/                 imagens deste README
```

Sem frameworks, sem build e sem dependências: só HTML, CSS e JavaScript.

## Rodar localmente

Basta abrir o `index.html` no navegador. Se preferir um servidor local:

```bash
git clone https://github.com/Sheila724/painel3Dservidor.git
cd painel3Dservidor
python3 -m http.server 8000
# abra http://localhost:8000  (ou http://localhost:8000/#tour)
```

## Publicar no GitHub Pages

1. No repositório, vá em **Settings › Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione a branch **main** e a pasta **/ (root)** e salve.
4. Em cerca de um minuto, o site fica em `https://sheila724.github.io/painel3Dservidor/`.

## Limitações

- As temperaturas do modo demo vêm de um **modelo simplificado**, não de medições.
- O desenho é **esquemático**: as proporções e a posição das peças lembram um servidor 2U típico, mas não representam um modelo específico.
- No modo real, o layout é fixo em 2 CPUs, 4 ventoinhas e 4 discos.
- Em ângulos muito inclinados, algumas faces podem se sobrepor na ordem errada: é o limite de um 3D desenhado em SVG, sem motor gráfico.

## Série Raio-X

- **#1** [Raio-X de um e-mail](https://github.com/Sheila724/raio-x-email): cole o cabeçalho de um e-mail e veja o caminho da mensagem e o resultado de SPF, DKIM e DMARC.
- **#2** Raio-X de um servidor (este projeto).

---

Feito por **Sheila** · [LinkedIn](https://www.linkedin.com/in/sheila-alvesaraujo) · [GitHub](https://github.com/Sheila724)
