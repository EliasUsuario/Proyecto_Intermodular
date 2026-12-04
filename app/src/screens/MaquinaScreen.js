// MaquinaScreen.js - ficha de una máquina o herramienta: coger y devolver

// Alumno: Elías Martínez
//
// Se llega aquí al escanear un QR de máquina (MAQ-...) o desde "Mis máquinas".
// Los botones salen según el estado de la máquina y quién eres:
// - Disponible = "Coger"
// - En uso por mí (o soy admin) = "Devolver" (con la opción de reportar daños)
// maqscree- Reservada / en mantenimiento = solo se explica por qué no se puede coger

import { useContext, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SesionContext } from '../sesion';
import { cogerMaquina, devolverMaquina, maquinaPorQr } from '../api';
import Boton from '../Boton';
import { colores, coloresEstado, estilos } from '../tema';
import { etiquetaEstado, formatearFecha } from '../formato';

export default function MaquinaScreen({ route, navigation }) {
  const { datos, desdeLista } = route.params; // la máquina que viene del escáner o de la lista
  const { sesion } = useContext(SesionContext);
  const insets = useSafeAreaInsets();
  const esAdmin = sesion.rol === 'administrador';

  const [maquina, setMaquina] = useState(datos); // se va actualizando tras cada acción
  const [enviando, setEnviando] = useState(false); // true mientras espero a la API
  const [mensaje, setMensaje] = useState(''); // confirmación en verde
  const [error, setError] = useState(''); // error en rojo
  const [verDanos, setVerDanos] = useState(false); // apartado "Reportar daños"
  const [incidencia, setIncidencia] = useState('');

  const esMia = maquina.estado === 'en_uso' && maquina.id_usuario_titular === sesion.id_usuario;
  const puedeCoger = maquina.estado === 'disponible';
  const puedeDevolver = maquina.estado === 'en_uso' && (esMia || esAdmin);
  const desde = formatearFecha(maquina.fecha_salida);

  // vuelve a pedir la máquina a la API para tener su estado al día
  // (por ejemplo, si otra persona la ha cogido mientras yo tenía la ficha abierta)
  async function actualizar(respaldo) {
    try {
      setMaquina(await maquinaPorQr(maquina.codigo_qr));
    } catch (e) {
      // si no se puede, al menos pongo lo que sé que ha pasado
      if (respaldo) {
        setMaquina({ ...maquina, ...respaldo });
      }
    }
  }

  async function coger() {
    if (enviando) {
      return;
    }
    setEnviando(true);
    setError('');
    setMensaje('');
    try {
      await cogerMaquina(maquina.id_maquina);
      setMensaje('Máquina asignada a tu nombre. Acuérdate de devolverla al terminar.');
      await actualizar({
        estado: 'en_uso',
        titular: sesion.nombre,
        id_usuario_titular: sesion.id_usuario,
        fecha_salida: new Date().toISOString(),
      });
    } catch (e) {
      setError(e.message); // por ejemplo "Esta máquina la tiene Pedro Ruiz"
      await actualizar(); // y miro cómo está ahora
    } finally {
      setEnviando(false);
    }
  }

  async function devolver() {
    if (enviando) {
      return;
    }
    const texto = incidencia.trim();
    if (verDanos && texto === '') {
      setMensaje('');
      setError('Describe el daño, o pulsa "No hay daños" si la máquina está bien.');
      return;
    }
    setEnviando(true);
    setError('');
    setMensaje('');
    try {
      const respuesta = await devolverMaquina(maquina.id_maquina, verDanos ? texto : null);
      setMensaje(
        respuesta.con_incidencia
          ? 'Máquina devuelta con la incidencia. Queda en mantenimiento hasta que la revise el administrador.'
          : 'Máquina devuelta. Gracias.'
      );
      setVerDanos(false);
      setIncidencia('');
      await actualizar({ estado: respuesta.estado, titular: null, id_usuario_titular: null, fecha_salida: null });
    } catch (e) {
      setError(e.message);
      await actualizar();
    } finally {
      setEnviando(false);
    }
  }

  // alterna el apartado de daños (al ocultarlo se borra lo escrito)
  function alternarDanos() {
    setVerDanos(!verDanos);
    setIncidencia('');
    setError('');
  }

  return (
    <KeyboardAvoidingView style={estilos.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* parte de arriba: qué máquina es y en qué estado está */}
      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={propios.nombre}>{maquina.nombre}</Text>
        <Text style={estilos.textoSecundario}>{maquina.categoria || 'Sin categoría'}</Text>
        {maquina.numero_serie ? <Text style={estilos.textoSecundario}>Nº de serie {maquina.numero_serie}</Text> : null}

        <View style={[propios.etiqueta, { backgroundColor: coloresEstado[maquina.estado] || colores.gris }]}>
          <Text style={propios.textoEtiqueta}>{etiquetaEstado(maquina.estado)}</Text>
        </View>

        {/* explicación según el estado */}
        {maquina.estado === 'disponible' && <Text style={propios.explicacion}>Está libre, puedes cogerla.</Text>}
        {maquina.estado === 'en_uso' && esMia && (
          <Text style={propios.explicacion}>La tienes tú{desde !== '' ? ' desde el ' + desde : ''}.</Text>
        )}
        {maquina.estado === 'en_uso' && !esMia && (
          <Text style={propios.explicacion}>
            La tiene {maquina.titular}
            {desde !== '' ? ' desde el ' + desde : ''}.
            {esAdmin ? ' Como administrador puedes devolverla en su nombre.' : ''}
          </Text>
        )}
        {maquina.estado === 'reservada' && (
          <Text style={propios.explicacion}>Está reservada por gerencia para una obra, no se puede coger.</Text>
        )}
        {maquina.estado === 'en_mantenimiento' && (
          <Text style={propios.explicacion}>Está en mantenimiento hasta que el administrador la revise.</Text>
        )}

        {mensaje !== '' && (
          <View style={[propios.cajaOk, { marginTop: 14 }]}>
            <Text style={propios.textoOk}>{mensaje}</Text>
          </View>
        )}
        {error !== '' && (
          <View style={[estilos.cajaError, { marginTop: 14 }]}>
            <Text style={estilos.textoError}>{error}</Text>
          </View>
        )}

        <Text style={[estilos.textoSecundario, { marginTop: 18, fontSize: 13 }]}>Código {maquina.codigo_qr}</Text>
      </ScrollView>

      {/* parte de abajo: los botones, cerca del pulgar */}
      <View style={[propios.panel, { paddingBottom: insets.bottom + 16 }]}>
        {puedeCoger && (
          <Boton texto="Coger" tipo="acento" onPress={coger} cargando={enviando} style={propios.botonGrande} estiloTexto={propios.textoGrande} />
        )}

        {puedeDevolver && (
          <>
            {verDanos && (
              <TextInput
                style={[estilos.input, propios.campoDanos]}
                value={incidencia}
                onChangeText={setIncidencia}
                accessibilityLabel="Descripción del daño"
                placeholder="Describe el daño (por ejemplo: cable roto)"
                placeholderTextColor={colores.gris}
                multiline
              />
            )}
            <Boton
              texto={verDanos ? 'Devolver con incidencia' : 'Devolver'}
              onPress={devolver}
              cargando={enviando}
              style={propios.botonGrande}
              estiloTexto={propios.textoGrande}
            />
            <Pressable onPress={alternarDanos} style={{ paddingVertical: 14, alignItems: 'center' }}>
              <Text style={[estilos.texto, { textDecorationLine: 'underline' }]}>
                {verDanos ? 'No hay daños' : 'Reportar daños'}
              </Text>
            </Pressable>
          </>
        )}

        <Boton
          texto={desdeLista ? 'Volver a mis máquinas' : 'Escanear otro'}
          tipo="secundario"
          onPress={() => navigation.goBack()}
          style={{ marginTop: puedeCoger ? 12 : 0 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const propios = StyleSheet.create({
  nombre: {
    fontSize: 28,
    fontWeight: '800',
    color: colores.tinta,
  },
  etiqueta: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 18,
  },
  textoEtiqueta: {
    color: colores.blanco,
    fontSize: 20,
    fontWeight: '800',
  },
  explicacion: {
    fontSize: 18,
    color: colores.tinta,
    marginTop: 14,
  },
  cajaOk: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 14,
  },
  textoOk: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: '600',
  },
  panel: {
    backgroundColor: colores.blanco,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colores.borde,
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  botonGrande: {
    minHeight: 88, // botón muy grande para pulsarlo con una mano
    borderRadius: 18,
  },
  textoGrande: {
    fontSize: 26,
    fontWeight: '800',
  },
  campoDanos: {
    height: 96,
    paddingTop: 14,
    marginBottom: 12,
    textAlignVertical: 'top',
  },
});
