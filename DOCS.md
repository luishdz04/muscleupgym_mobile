# 📚 Índice de Documentación - MuscleUp Gym Mobile

Guía completa de toda la documentación disponible del proyecto.

## 🎯 Documentos Principales

### 1. [README.md](./README.md) 👈 **Empieza aquí**
**Para**: Nuevos desarrolladores, usuarios

**Contenido**:
- ✨ Características de la app
- 🚀 Inicio rápido (instalación y setup)
- 📱 Cómo ver la app en tu teléfono
- 🛠️ Tecnologías usadas
- 📂 Estructura del proyecto
- 🎨 Sistema de colores

**Tiempo de lectura**: 5 minutos

---

### 2. [CLAUDE.md](./CLAUDE.md) 🤖 **Para Claude Code**
**Para**: Claude Code, desarrolladores avanzados

**Contenido**:
- 🏗️ Arquitectura completa del proyecto
- 🔄 Relación con el proyecto web
- 🗄️ Esquema de base de datos detallado
- 🎨 Sistema de design (theme centralizado)
- 📡 Integración con Supabase
- 🔐 Flujos de autenticación
- 📝 Guías de implementación completas
- ⚠️ Errores comunes y soluciones
- 🎯 Funcionalidades implementadas y roadmap

**Tiempo de lectura**: 30 minutos

**Secciones clave**:
- Sistema de colores y theme
- Patrones de queries a Supabase
- Creación de pantallas y componentes
- Sincronización web ↔ móvil
- Roles y permisos

---

### 3. [DESARROLLO.md](./DESARROLLO.md) 💻 **Guía rápida**
**Para**: Desarrolladores en activo

**Contenido**:
- 🚀 Instalación y setup
- 📦 Dependencias principales
- 🎨 Uso correcto del sistema de colores
- 🔐 Uso de AuthContext
- 🗄️ Queries a Supabase (ejemplos)
- 🧩 Crear nueva pantalla (paso a paso)
- 🧩 Crear componente reutilizable
- 📊 Patrones de código comunes
- 🐛 Debugging tips
- ⚠️ Problemas comunes y fixes
- 📝 Checklist para PRs

**Tiempo de lectura**: 15 minutos

**Úsalo para**:
- Referencia rápida mientras codeas
- Copy-paste de código base
- Resolver problemas comunes

---

### 4. [ARQUITECTURA.md](./ARQUITECTURA.md) 🏛️ **Visión del sistema**
**Para**: Arquitectos, desarrolladores senior, stakeholders

**Contenido**:
- 📊 Diagramas del sistema completo
- 🌐 Componentes del ecosistema (web + móvil)
- 🔄 Flujos de datos detallados
- 🔐 Roles y permisos completos
- 📊 Base de datos compartida
- 🎨 Diseño y branding
- 🔧 Variables de entorno
- 🚀 Deployment
- 📈 Escalabilidad
- 🛡️ Seguridad
- 📊 Monitoreo
- 🔮 Roadmap completo

**Tiempo de lectura**: 20 minutos

**Úsalo para**:
- Entender el big picture
- Decisiones de arquitectura
- Planning de features
- Onboarding de nuevos devs

---

## 🎯 Flujo de Lectura Recomendado

### Para Nuevos Desarrolladores

```
1. README.md (5 min)
   ↓
2. Instalar y correr la app
   ↓
3. DESARROLLO.md (15 min)
   ↓
4. Empezar a codear (con DESARROLLO.md de referencia)
   ↓
5. CLAUDE.md (cuando necesites detalles profundos)
   ↓
6. ARQUITECTURA.md (cuando necesites contexto completo)
```

### Para Claude Code

```
1. CLAUDE.md completo (entender todo el sistema)
   ↓
2. ARQUITECTURA.md (contexto del ecosistema)
   ↓
3. DESARROLLO.md (patrones de código)
   ↓
4. Empezar a trabajar en features
```

### Para Stakeholders

```
1. README.md (overview rápido)
   ↓
2. ARQUITECTURA.md (sección de componentes y roadmap)
```

---

## 📖 Documentación Externa

### Proyecto Web (Relacionado)
- **CLAUDE.md Web**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\CLAUDE.md`
- **Schema DB**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\SCHEMA_COMPLETO.txt`
- **Theme Web**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\src\theme.ts`

### Tecnologías
- [Expo Docs](https://docs.expo.dev/)
- [React Native](https://reactnative.dev/)
- [React Navigation](https://reactnavigation.org/)
- [React Native Paper](https://callstack.github.io/react-native-paper/)
- [Supabase JS](https://supabase.com/docs/reference/javascript)

---

## 🔍 Buscar por Tema

### Autenticación
- **Setup inicial**: DESARROLLO.md → "Autenticación"
- **Flujos completos**: CLAUDE.md → "Autenticación"
- **Context API**: DESARROLLO.md → "Usar AuthContext"
- **Diagramas**: ARQUITECTURA.md → "Flujo de Datos"

### Base de Datos
- **Queries básicas**: DESARROLLO.md → "Base de Datos"
- **Esquema completo**: CLAUDE.md → "Esquema de Base de Datos"
- **Sincronización**: ARQUITECTURA.md → "Base de Datos Compartida"

### Design System
- **Paleta de colores**: README.md → "Theme"
- **Uso correcto**: DESARROLLO.md → "Sistema de Colores"
- **Theme completo**: CLAUDE.md → "Sistema de Design"
- **Consistencia**: ARQUITECTURA.md → "Diseño y Branding"

### Crear Features
- **Pantalla nueva**: DESARROLLO.md → "Crear Nueva Pantalla"
- **Componente**: DESARROLLO.md → "Crear Componente Reutilizable"
- **Guía completa**: CLAUDE.md → "Guías de Implementación"
- **Checklist**: DESARROLLO.md → "Checklist para PRs"

### Problemas
- **Errores comunes**: DESARROLLO.md → "Problemas Comunes"
- **Errores detallados**: CLAUDE.md → "Errores Comunes"
- **Debugging**: DESARROLLO.md → "Debugging"

### Roadmap
- **Features próximas**: README.md → "Próximas Características"
- **Implementadas**: CLAUDE.md → "Funcionalidades Implementadas"
- **Roadmap completo**: ARQUITECTURA.md → "Roadmap"

---

## ✅ Checklist de Lectura

### Antes de empezar a desarrollar:
- [ ] Leer README.md completo
- [ ] Instalar y correr la app exitosamente
- [ ] Leer DESARROLLO.md secciones: Setup, Colores, Auth, Base de Datos
- [ ] Entender estructura de carpetas
- [ ] Probar login con usuario de prueba

### Antes de crear una feature:
- [ ] Leer CLAUDE.md sección relevante
- [ ] Revisar patrones en DESARROLLO.md
- [ ] Verificar consistencia con proyecto web
- [ ] Usar colorTokens del theme
- [ ] Implementar loading states
- [ ] Manejar errores correctamente

### Antes de hacer PR:
- [ ] Seguir checklist en DESARROLLO.md
- [ ] Probar en Android e iOS
- [ ] Logs de debugging agregados
- [ ] Sin hardcoded values
- [ ] TypeScript types definidos

---

## 🆘 ¿Necesitas Ayuda?

### Pregunta Rápida
→ Busca en **DESARROLLO.md**

### Entender algo profundo
→ Lee **CLAUDE.md**

### Ver el big picture
→ Revisa **ARQUITECTURA.md**

### Setup inicial
→ Sigue **README.md**

---

## 📝 Mantener la Documentación

### Al agregar una feature:
1. Actualizar README.md (si es feature principal)
2. Actualizar CLAUDE.md (guías de implementación)
3. Agregar ejemplos a DESARROLLO.md (si es patrón común)
4. Actualizar ARQUITECTURA.md (si afecta arquitectura)

### Al cambiar arquitectura:
1. Actualizar ARQUITECTURA.md (diagramas y flujos)
2. Actualizar CLAUDE.md (esquema y patrones)
3. Actualizar DESARROLLO.md (si afecta desarrollo diario)

### Al agregar dependencia:
1. Actualizar package.json
2. Actualizar README.md (lista de tecnologías)
3. Documentar uso en DESARROLLO.md

---

**Última actualización**: 2025-10-27
**Mantenedores**: MuscleUp Gym Tech Team

¿Falta algo? ¡Agrégalo! La documentación es un proyecto vivo. 📚✨
