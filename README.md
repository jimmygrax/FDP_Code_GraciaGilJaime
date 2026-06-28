# FDP_Code_GraciaGilJaime

**Trabajo de Fin de Grado — Jaime Gracia Gil**  
Plataforma de Crowdfunding Descentralizada sobre Ethereum con contratos inteligentes en Solidity y frontend en Next.js.

---

## 📁 Estructura del Proyecto

```
TFG FINAL/
├── contracts/                  # Contratos inteligentes en Solidity
│   ├── CrowdfundingFactory.sol # Factory para crear campañas
│   └── CrowdfundingEscrow.sol  # Lógica de escrow por campaña
├── scripts/
│   └── deploy.js               # Script de despliegue con Hardhat
├── frontend/                   # Aplicación Next.js (interfaz web)
│   ├── app/                    # Páginas y componentes
│   ├── utils/                  # Conexión con contratos y Firebase
│   └── package.json
├── hardhat.config.js           # Configuración de Hardhat y redes
├── package.json                # Dependencias del proyecto Hardhat
└── .env                        # Variables de entorno (NO incluido en el repo)
```

---

## ⚙️ Requisitos Previos

Asegúrate de tener instalado lo siguiente antes de empezar:

- **Node.js** v18 o superior → [https://nodejs.org](https://nodejs.org)
- **npm** (incluido con Node.js)
- **MetaMask** instalado en el navegador → [https://metamask.io](https://metamask.io)
- **Git** (opcional, para clonar el repositorio)

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar o descomprimir el proyecto

Si tienes el ZIP, descomprímelo en la carpeta que prefieras.  
Si quieres clonar desde GitHub:

```bash
git clone https://github.com/jimmygrax/FDP_Code_GraciaGilJaime.git
cd FDP_Code_GraciaGilJaime
```

---

### 2. Instalar dependencias de Hardhat (raíz del proyecto)

Desde la **carpeta raíz** del proyecto (donde está `hardhat.config.js`):

```bash
npm install
```

Esto instalará Hardhat y todas sus herramientas (`@nomicfoundation/hardhat-toolbox`, etc.) en la carpeta `node_modules/` de la raíz.

---

### 3. Instalar dependencias del Frontend

```bash
cd frontend
npm install
```

Esto instalará Next.js, ethers.js, Firebase y el resto de librerías del frontend.

---

### 4. Configurar las variables de entorno

En la **raíz del proyecto**, crea un archivo `.env` con el siguiente contenido:

```env
# Clave privada de tu wallet (sin el prefijo 0x)
PRIVATE_KEY=tu_clave_privada_aqui

# URL RPC de Sepolia (puedes obtenerla gratis en https://alchemy.com o https://infura.io)
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/tu_api_key

# API Key de Etherscan para verificar contratos (opcional)
ETHERSCAN_API_KEY=tu_etherscan_api_key
```

> ⚠️ **NUNCA compartas tu clave privada ni subas el `.env` a GitHub.**

---

## 🔨 Uso con Hardhat (Red Local)

### Compilar los contratos

```bash
npx hardhat compile
```

Genera los archivos ABI y bytecode en la carpeta `artifacts/`.

---

### Iniciar la red local de Hardhat

```bash
npx hardhat node
```

Esto levanta una blockchain local en `http://127.0.0.1:8545` con **20 cuentas de prueba** precargadas con ETH. Deja esta terminal abierta.

---

### Desplegar los contratos en local

Abre **otra terminal** en la raíz del proyecto y ejecuta:

```bash
npx hardhat run scripts/deploy.js --network hardhat
```

Anota la dirección del contrato `CrowdfundingFactory` que aparece en consola, la necesitarás en el frontend.

---

### Configurar MetaMask para la red local

1. Abre MetaMask → **Añadir red manualmente**
2. Usa estos datos:
   - **Nombre**: Hardhat Local
   - **URL RPC**: `http://127.0.0.1:8545`
   - **Chain ID**: `1337`
   - **Símbolo**: ETH
3. Importa una de las cuentas de prueba usando su clave privada (las muestra `npx hardhat node` al arrancar)

---

## 🌐 Ejecutar el Frontend

Desde la carpeta `frontend/`:

```bash
npm run dev
```

La aplicación estará disponible en: **http://localhost:3000**

---

## 🧪 Despliegue en Testnet Sepolia (Opcional)

Si quieres probar en la red pública de pruebas Sepolia:

1. Asegúrate de tener el `.env` configurado con `PRIVATE_KEY` y `SEPOLIA_RPC_URL`
2. Consigue ETH de prueba en: [https://sepoliafaucet.com](https://sepoliafaucet.com)
3. Despliega con:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

---

## 📦 Contratos Inteligentes

| Contrato | Descripción |
|----------|-------------|
| `CrowdfundingFactory.sol` | Crea y registra nuevas campañas de crowdfunding |
| `CrowdfundingEscrow.sol` | Gestiona los fondos de cada campaña con lógica de escrow |

- **Compilador Solidity**: `0.8.20`
- **Framework**: Hardhat `^2.28.6`

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Smart Contracts | Solidity 0.8.20 |
| Entorno Blockchain | Hardhat |
| Frontend | Next.js 14 + React 18 |
| Conexión Web3 | ethers.js v6 |
| Autenticación | Firebase |
| Wallet | MetaMask |
| Testnet | Ethereum Sepolia |

---

## ❓ Solución de Problemas Comunes

**`Cannot find module '...'`**  
→ No has ejecutado `npm install`. Hazlo en la raíz y en `frontend/`.

**`HardhatError: Cannot connect to network`**  
→ Asegúrate de que `npx hardhat node` está corriendo en otra terminal.

**MetaMask no conecta con la red local**  
→ Verifica que el Chain ID es `1337` y la URL RPC es `http://127.0.0.1:8545`.

**`nonce too high` en MetaMask**  
→ Ve a MetaMask → Configuración → Avanzado → **Limpiar datos de actividad**. Ocurre al reiniciar la red local.

**El frontend no encuentra el contrato**  
→ Actualiza la dirección del contrato en `frontend/utils/contracts.js` con la que obtuviste al desplegar.

---

## 👤 Autor

**Jaime Gracia Gil**  
Trabajo de Fin de Grado — Universidad Francisco de Vitoria (UFV)  
Curso 2025-2026
