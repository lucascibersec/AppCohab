import { MaterialCommunityIcons } from '@expo/vector-icons';
import { onValue, push, ref, remove, update } from "firebase/database";
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';
import { db } from "../../firebaseConfig";

// --- INTERFACES ---
interface Mensagem { id: string; texto: string; autor: string; timestamp: number; }
interface Chamado { 
  id: string; usuario: string; cpf: string; servico: string; status: string; data: string; hora: string; 
  atendente?: string; totalMensagens?: number; dataAgendamento?: string; horaAgendamento?: string;
}
interface Usuario { id: string; nome: string; senha: string; cargo: string; }

export default function AppPrincipal() {
  // --- ESTADOS ---
  const [perfil, setPerfil] = useState<string | null>(null);
  const [menuMutuario, setMenuMutuario] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [sobrenome, setSobrenome] = useState('');
  const [cpf, setCpf] = useState('');
  const [userLogin, setUserLogin] = useState('');
  const [senhaLogin, setSenhaLogin] = useState('');
  const [isLogged, setIsLogged] = useState(false);
  const [usuarioLogado, setUsuarioLogado] = useState<Usuario | null>(null);
  const [chamados, setChamados] = useState<Chamado[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [chatVisivel, setChatVisivel] = useState(false);
  const [chamadoAtivo, setChamadoAtivo] = useState<Chamado | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [textoMensagem, setTextoMensagem] = useState('');
  const [modalEquipe, setModalEquipe] = useState(false);
  const [editandoUser, setEditandoUser] = useState<Usuario | null>(null);
  const [novoUserNome, setNovoUserNome] = useState(''); 
  const [novoUserSenha, setNovoUserSenha] = useState('');
  const [modalAgendamento, setModalAgendamento] = useState(false);
  const [dataAgendada, setDataAgendada] = useState('');
  const [horaAgendada, setHoraAgendada] = useState('');
  const [verificandoUpdate, setVerificandoUpdate] = useState(true);

  const servicosList = ["Boleto", "2ª via de Boleto", "Escritura", "2ª via de Escritura", "Parcelas Pagas", "Parcelas Faltantes", "Valor Total Pago", "Valor Total da Dívida", "Agendamento"];

  // --- DASHBOARD ---
  const stats = {
    abertos: chamados.filter(c => c.status === 'Aberto').length,
    capturas: chamados.filter(c => c.status === 'Capturado').length,
    atendimento: chamados.filter(c => c.status === 'Em Atendimento').length,
    fim: chamados.filter(c => c.status === 'Finalizado').length,
  };

  // --- SINCRONIZAÇÃO ---
  useEffect(() => {
    onValue(ref(db, 'chamados/'), (snapshot) => {
      const data = snapshot.val();
      setChamados(data ? Object.keys(data).map(key => ({ id: key, ...data[key] })).reverse() : []);
    });
    onValue(ref(db, 'usuarios/'), (snapshot) => {
      const data = snapshot.val();
      setUsuarios(data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : []);
    });
    setVerificandoUpdate(false);
  }, []);

  useEffect(() => {
    if (chamadoAtivo && chatVisivel) {
      onValue(ref(db, `chats/${chamadoAtivo.id}`), (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const lista: Mensagem[] = Object.keys(data).map(key => ({ id: key, ...data[key] }));
          setMensagens(lista.sort((a, b) => a.timestamp - b.timestamp));
          update(ref(db, `chamados/${chamadoAtivo.id}`), { totalMensagens: lista.length });
        } else { setMensagens([]); }
      });
    }
  }, [chamadoAtivo, chatVisivel]);

  // --- MÁSCARAS ---
  const mascaraCPF = (v: string) => {
    let r = v.replace(/\D/g, "").slice(0, 11);
    if (r.length > 9) r = r.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    else if (r.length > 6) r = r.replace(/(\d{3})(\d{3})(\d{3})/, "$1.$2.$3");
    else if (r.length > 3) r = r.replace(/(\d{3})(\d{3})/, "$1.$2");
    setCpf(r);
  };

  const mascaraData = (v: string) => {
    let r = v.replace(/\D/g, "").slice(0, 8);
    if (r.length >= 5) r = r.replace(/(\d{2})(\d{2})(\d{4})/, "$1/$2/$3");
    else if (r.length >= 3) r = r.replace(/(\d{2})(\d{2})/, "$1/$2");
    setDataAgendada(r);
  };

  const mascaraHora = (v: string) => {
    let r = v.replace(/\D/g, "").slice(0, 4);
    if (r.length >= 3) r = r.replace(/(\d{2})(\d{2})/, "$1:$2");
    setHoraAgendada(r);
  };

  // --- FUNÇÕES ---
  const handleAcessoMutuario = () => {
    if (!nome.trim() || !sobrenome.trim() || cpf.length < 14) return Alert.alert("Erro", "Preencha Nome, Sobrenome e CPF.");
    setMenuMutuario('escolha');
  };

  const sairLimparTudo = () => {
    setNome(''); setSobrenome(''); setCpf(''); setUserLogin(''); setSenhaLogin('');
    setIsLogged(false); setUsuarioLogado(null); setPerfil(null); setMenuMutuario(null);
  };

  const confirmarAbertura = (s: string, dAg?: string, hAg?: string) => {
    const agora = new Date();
    push(ref(db, 'chamados/'), {
      usuario: `${nome.trim()} ${sobrenome.trim()}`, cpf, servico: s, status: "Aberto",
      data: agora.toLocaleDateString('pt-BR'), hora: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      dataAgendamento: dAg || null, horaAgendamento: hAg || null, totalMensagens: 0
    }).then(() => { setMenuMutuario('acompanhar'); setModalAgendamento(false); });
  };

  if (verificandoUpdate) return <View style={styles.center}><ActivityIndicator size="large" color="#005594" /></View>;

  if (!perfil) return (
    <View style={styles.center}>
      <Image source={require('../../assets/icon.png')} style={styles.logoImg} resizeMode="contain" />
      <Text style={styles.logoText}>Cohab Facilite Delta</Text>
      <TouchableOpacity style={styles.cardBtnP} onPress={() => setPerfil('mutuario')}><Text style={styles.tWhite}>SOU MUTUÁRIO</Text></TouchableOpacity>
      <TouchableOpacity style={[styles.cardBtnP, {backgroundColor: '#003366'}]} onPress={() => setPerfil('adm')}><Text style={styles.tWhite}>SOU EQUIPE / ADM</Text></TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.mainContainer}>
      <TouchableOpacity onPress={sairLimparTudo} style={styles.btnSair}><Text style={styles.tWhite}>← LOGOUT</Text></TouchableOpacity>
      
      <FlatList
        ListHeaderComponent={<View>
          {isLogged ? (
            <View>
              <View style={styles.statsRow}>
                <View style={[styles.statBox, {borderLeftColor: 'red'}]}><Text style={styles.statN}>{stats.abertos}</Text><Text style={styles.statL}>Novos</Text></View>
                <View style={[styles.statBox, {borderLeftColor: 'blue'}]}><Text style={styles.statN}>{stats.capturas}</Text><Text style={styles.statL}>Capturas</Text></View>
                <View style={[styles.statBox, {borderLeftColor: 'orange'}]}><Text style={styles.statN}>{stats.atendimento}</Text><Text style={styles.statL}>Curso</Text></View>
                <View style={[styles.statBox, {borderLeftColor: 'green'}]}><Text style={styles.statN}>{stats.fim}</Text><Text style={styles.statL}>Fim</Text></View>
              </View>
              {usuarioLogado?.nome?.toLowerCase() === 'lucas' && (
                <View style={styles.admPanel}>
                  <TouchableOpacity style={styles.btnAdm} onPress={() => {setModalEquipe(true); setEditandoUser(null);}}><Text style={styles.tWhite}>+ CADASTRAR EQUIPE</Text></TouchableOpacity>
                  {usuarios.map(u => (
                    <View key={u.id} style={styles.cardUser}>
                      <Text style={{fontWeight:'bold'}}>{u.nome}</Text>
                      <View style={{flexDirection: 'row', gap: 15}}>
                        <TouchableOpacity onPress={() => { setEditandoUser(u); setNovoUserNome(u.nome); setNovoUserSenha(u.senha); setModalEquipe(true); }}><MaterialCommunityIcons name="pencil" size={20} color="#2196F3" /></TouchableOpacity>
                        <TouchableOpacity onPress={() => remove(ref(db, `usuarios/${u.id}`)) }><MaterialCommunityIcons name="delete" size={20} color="red" /></TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : perfil === 'mutuario' ? (
            <View>
              {!menuMutuario ? (
                <View style={{gap: 15}}>
                  <TextInput style={styles.input} placeholder="Nome" value={nome} onChangeText={setNome} />
                  <TextInput style={styles.input} placeholder="Sobre nome" value={sobrenome} onChangeText={setSobrenome} />
                  <TextInput style={styles.input} placeholder="CPF" value={cpf} onChangeText={mascaraCPF} keyboardType="numeric" maxLength={14} />
                  <TouchableOpacity style={styles.btn} onPress={handleAcessoMutuario}><Text style={styles.tWhite}>PROSSEGUIR</Text></TouchableOpacity>
                </View>
              ) : menuMutuario === 'escolha' ? (
                <View style={{gap: 15}}><TouchableOpacity style={styles.btnMenuLarge} onPress={() => setMenuMutuario('novo')}><Text style={styles.tWhiteLarge}>ABRIR NOVO CHAMADO</Text></TouchableOpacity><TouchableOpacity style={[styles.btnMenuLarge, {backgroundColor: '#555'}]} onPress={() => setMenuMutuario('acompanhar')}><Text style={styles.tWhiteLarge}>MEUS CHAMADOS</Text></TouchableOpacity></View>
              ) : menuMutuario === 'novo' && (
                <View style={styles.grid}>{servicosList.map(s => <TouchableOpacity key={s} style={styles.servicoCard} onPress={() => s === 'Agendamento' ? setModalAgendamento(true) : confirmarAbertura(s)}><Text style={styles.servicoTexto}>{s}</Text></TouchableOpacity>)}</View>
              )}
            </View>
          ) : (
            <View style={{gap: 15}}>
              <TextInput style={styles.input} placeholder="Usuário" value={userLogin} onChangeText={setUserLogin} autoCapitalize="none" />
              <TextInput style={styles.input} placeholder="Senha" value={senhaLogin} secureTextEntry onChangeText={setSenhaLogin} />
              <TouchableOpacity style={styles.btn} onPress={() => {
                const l = userLogin.trim().toLowerCase();
                if(l==='lucas' && senhaLogin==='123') { setIsLogged(true); setUsuarioLogado({id:'a', nome:'Lucas', senha:'123', cargo:'ADM'}); }
                else { const u = usuarios.find(x => x.nome.toLowerCase() === l && x.senha === senhaLogin); if(u){ setIsLogged(true); setUsuarioLogado(u); } else { Alert.alert("Erro", "Login Inválido"); } }
              }}><Text style={styles.tWhite}>ENTRAR</Text></TouchableOpacity>
            </View>
          )}
        </View>}
        data={isLogged ? chamados : (menuMutuario === 'acompanhar' ? chamados.filter(c => c.cpf === cpf) : [])}
        renderItem={({ item: c }) => (
          <View style={styles.cardC}>
            <View style={{flex: 1}}>
              <Text style={{fontWeight: 'bold', fontSize: 16}}>{c.usuario}</Text>
              <Text style={{fontSize: 13, color: '#005594'}}>{c.servico} - {c.status}</Text>
              {c.dataAgendamento && <Text style={{fontSize: 11, color: 'blue'}}>📅 {c.dataAgendamento} às {c.horaAgendamento}</Text>}
            </View>
            <TouchableOpacity style={styles.chatBtn} onPress={() => {setChamadoAtivo(c); setChatVisivel(true);}}>
               <MaterialCommunityIcons name="chat" size={24} color="#fff" />
               {c.totalMensagens !== undefined && c.totalMensagens > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{c.totalMensagens}</Text></View>}
            </TouchableOpacity>
          </View>
        )}
      />

      {/* MODAIS */}
      <Modal visible={chatVisivel} animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{flex: 1}}>
          <View style={styles.chatHeader}><TouchableOpacity onPress={() => setChatVisivel(false)}><Text style={{fontWeight: 'bold', color: '#005594'}}>← Voltar</Text></TouchableOpacity></View>
          <ScrollView style={{flex: 1, padding: 15, backgroundColor: '#f9f9f9'}}>{mensagens.map((m, idx) => (
            <View key={idx} style={[styles.balao, m.autor === (isLogged ? usuarioLogado?.nome : nome) ? styles.balaoEu : styles.balaoOutro]}><Text style={{fontSize: 9, fontWeight: 'bold'}}>{m.autor}</Text><Text>{m.texto}</Text></View>
          ))}</ScrollView>
          <View style={styles.inputArea}><TextInput style={styles.inputChat} value={textoMensagem} onChangeText={setTextoMensagem} placeholder="Digite..." /><TouchableOpacity onPress={() => {
            if (!textoMensagem.trim()) return;
            push(ref(db, `chats/${chamadoAtivo?.id}`), { texto: textoMensagem.trim(), autor: isLogged ? usuarioLogado?.nome : nome, timestamp: Date.now() }).then(() => setTextoMensagem(''));
          }}><MaterialCommunityIcons name="send" size={28} color="#2196F3" /></TouchableOpacity></View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={modalEquipe} transparent animationType="slide">
        <View style={styles.overlay}><View style={styles.modalCard}>
          <Text style={styles.titulo}>{editandoUser ? "Editar Membro" : "Novo Membro"}</Text>
          <TextInput style={styles.input} placeholder="Nome" value={novoUserNome} onChangeText={setNovoUserNome} />
          <TextInput style={styles.input} placeholder="Senha" value={novoUserSenha} onChangeText={setNovoUserSenha} />
          <TouchableOpacity style={styles.btn} onPress={() => {
            if (editandoUser) update(ref(db, `usuarios/${editandoUser.id}`), { nome: novoUserNome, senha: novoUserSenha });
            else push(ref(db, 'usuarios/'), { nome: novoUserNome, senha: novoUserSenha, cargo: 'C' });
            setModalEquipe(false);
          }}><Text style={styles.tWhite}>SALVAR</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setModalEquipe(false)}><Text style={{color:'red', textAlign:'center', marginTop:15}}>Fechar</Text></TouchableOpacity>
        </View></View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#f5f7f9', paddingHorizontal: 20, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', padding: 25, backgroundColor: '#fff' },
  logoImg: { width: 140, height: 140, alignSelf: 'center', marginBottom: 20 },
  logoText: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', color: '#005594', marginBottom: 50 },
  cardBtnP: { padding: 30, borderRadius: 15, backgroundColor: '#2196F3', marginBottom: 20, alignItems: 'center' },
  tWhite: { color: '#fff', fontWeight: 'bold' },
  btnSair: { backgroundColor: '#d32f2f', padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  input: { backgroundColor: '#fff', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 10 },
  btn: { backgroundColor: '#2196F3', padding: 18, borderRadius: 10, alignItems: 'center' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  statBox: { backgroundColor: '#fff', width: '23%', padding: 10, borderRadius: 8, borderLeftWidth: 5, elevation: 2 },
  statN: { fontSize: 18, fontWeight: 'bold' },
  statL: { fontSize: 9, color: '#666' },
  cardC: { backgroundColor: '#fff', padding: 15, borderRadius: 15, marginBottom: 10, flexDirection: 'row', alignItems: 'center', elevation: 2, borderLeftWidth: 6, borderLeftColor: '#005594' },
  chatBtn: { backgroundColor: '#4CAF50', padding: 12, borderRadius: 10 },
  badge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#FFD700', borderRadius: 10, width: 22, height: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#000' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  servicoCard: { backgroundColor: '#fff', width: '48%', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#2196F3', alignItems: 'center' },
  servicoTexto: { fontWeight: 'bold', color: '#005594', fontSize: 11, textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#fff', padding: 30, borderRadius: 25 },
  titulo: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 15 },
  chatHeader: { padding: 20, paddingTop: 50, borderBottomWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
  balao: { padding: 12, borderRadius: 15, marginBottom: 10, maxWidth: '85%' },
  balaoEu: { alignSelf: 'flex-end', backgroundColor: '#dcf8c6' },
  balaoOutro: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' },
  inputArea: { flexDirection: 'row', padding: 15, borderTopWidth: 1, borderColor: '#eee', alignItems: 'center', backgroundColor: '#fff', paddingBottom: 30 },
  inputChat: { flex: 1, backgroundColor: '#f0f2f5', padding: 15, borderRadius: 25, marginRight: 10 },
  admPanel: { backgroundColor: '#e3f2fd', padding: 15, borderRadius: 15, marginBottom: 15 },
  btnAdm: { backgroundColor: '#003366', padding: 12, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  cardUser: { backgroundColor: '#fff', padding: 10, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5, alignItems: 'center' },
  btnMenuLarge: { backgroundColor: '#2196F3', padding: 30, borderRadius: 20, alignItems: 'center', marginBottom: 20 },
  tWhiteLarge: { color: '#fff', fontWeight: 'bold', fontSize: 18 }
});
