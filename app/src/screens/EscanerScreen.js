// EscanerScreen.js - lee un QR con la cámara y enseña qué material o máquina es
// Alumno: Elías Martínez
//
// Si es un consumible (CON-...) abre su ficha con los botones +1 / -1.
// Si es una máquina (MAQ-...) enseña de momento sus datos aquí (coger y devolver llegan en el siguiente paso).
// Si la cámara falla (o en el emulador) se puede escribir el código a mano.

import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buscarPorQr } from '../api';
import Boton from '../Boton';
import { colores, estilos } from '../tema';

export default function EscanerScreen({ navigation }) {
  const [permiso, pedirPermiso] = useCameraPermissions(); // permiso de la cámara
  const enfocada = useIsFocused(); // true si esta pantalla es la que se está viendo
  const insets = useSafeAreaInsets();

  const [codigoManual, setCodigoManual] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');

  // Por lo que he leido, la cámara lee el mismo QR muchas veces por segundo. 
  // Esta variable hace que solo se procese una lectura hasta que el usuario pulse "Escanear otro". (uso useRef porque cambia al momento, sin esperar a que se repinte la pantalla)
  const bloqueo = useRef(false);

  async function buscar(codigo) {
    bloqueo.current = true;
    setBuscando(true);
    setError('');
    let abriendoFicha = false;
    try {
      const respuesta = await buscarPorQr(codigo);
      abriendoFicha = true;
      // cada tipo tiene su propia pantalla
      if (respuesta.tipo === 'consumible') {
        navigation.navigate('Consumible', { datos: respuesta.datos });
      } else {
        navigation.navigate('Maquina', { datos: respuesta.datos });
      }
    } catch (e) {
      setError(e.message);
    } finally {
      if (!abriendoFicha) {
        setBuscando(false); // si abro la ficha dejo la ruedecita hasta que se cambie de pantalla
      }
    }
  }

  // la cámara llama a esta función cada vez que lee un QR
  function alEscanear(lectura) {
    if (bloqueo.current) {
      return; // ya estoy procesando uno
    }
    buscar(lectura.data);
  }

  // búsqueda escribiendo el código a mano
  function buscarManual() {
    Keyboard.dismiss();
    if (bloqueo.current || codigoManual.trim() === '') {
      return;
    }
    buscar(codigoManual.trim().toUpperCase()); // los códigos van en mayúsculas
  }

  // vuelve a dejar la cámara lista para otro QR
  function escanearOtro() {
    bloqueo.current = false;
    setBuscando(false);
    setError('');
    setCodigoManual('');
  }

  // cada vez que esta pantalla vuelve a verse (por ejemplo al volver de una ficha) la dejo lista para escanear otro
  useFocusEffect(
    useCallback(() => {
      escanearOtro();
    }, [])
  );

  return (
    <KeyboardAvoidingView style={estilos.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* parte de arriba: la cámara */}
      <View style={propios.camara}>
        {permiso === null ? (
          <View style={propios.sinCamara}>
            <ActivityIndicator color={colores.blanco} />
          </View>
        ) : !permiso.granted ? (
          <View style={propios.sinCamara}>
            <Text style={propios.textoSinCamara}>Hace falta el permiso de la cámara para leer los códigos QR.</Text>
            {permiso.canAskAgain ? (
              <Boton texto="Dar permiso" tipo="acento" onPress={pedirPermiso} style={{ marginTop: 16 }} />
            ) : (
              <Boton
                texto="Abrir los ajustes del móvil"
                tipo="acento"
                onPress={() => Linking.openSettings()}
                style={{ marginTop: 16 }}
              />
            )}
          </View>
        ) : enfocada ? (
          // la cámara solo está montada mientras esta pantalla se ve (en Expob se recomienda no dejarla activa en pantallas que están por debajo de otras)
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={alEscanear}
            />
            {/* marco para saber dónde apuntar */}
            <View style={propios.marco} pointerEvents="none" />
          </>
        ) : null}
      </View>

      {/* parte de abajo: error o ayuda (cerca del pulgar) */}
      <ScrollView
        style={propios.panel}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}
        keyboardShouldPersistTaps="handled"
      >
        {buscando && (
          <View style={{ alignItems: 'center', paddingVertical: 24 }}>
            <ActivityIndicator size="large" color={colores.azul} />
            <Text style={[estilos.textoSecundario, { marginTop: 10 }]}>Buscando...</Text>
          </View>
        )}

        {!buscando && error !== '' && (
          <>
            <View style={estilos.cajaError}>
              <Text style={estilos.textoError}>{error}</Text>
            </View>
            <Boton texto="Escanear otro" onPress={escanearOtro} style={{ marginTop: 16 }} />
          </>
        )}

        {!buscando && error === '' && (
          <>
            <Text style={estilos.texto}>Apunta al QR del material o de la herramienta.</Text>
            <Text style={[estilos.textoSecundario, { marginTop: 18, marginBottom: 6 }]}>
              ¿No lo lee? Escribe el código (por ejemplo CON-0001 o MAQ-0001).
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[estilos.input, { flex: 1 }]}
                value={codigoManual}
                accessibilityLabel="Código del material"
                onChangeText={setCodigoManual}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="CON-0001"
                placeholderTextColor={colores.gris}
                onSubmitEditing={buscarManual}
              />
              <Boton texto="Buscar" onPress={buscarManual} style={{ height: 56, minHeight: 56 }} />
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const propios = StyleSheet.create({
  camara: {
    flex: 1,
    backgroundColor: '#111820',
  },
  sinCamara: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  textoSinCamara: {
    color: colores.blanco,
    fontSize: 17,
    textAlign: 'center',
  },
  marco: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 220,
    height: 220,
    marginTop: -110,
    marginLeft: -110,
    borderWidth: 4,
    borderColor: colores.amarillo,
    borderRadius: 20,
  },
  panel: {
    flexGrow: 0, // el panel solo ocupa lo que necesita y la cámara el resto
    maxHeight: '60%',
    backgroundColor: colores.fondo,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});
