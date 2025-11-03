import { useState, useEffect } from 'react'
import { FilaService } from '../lib/filaService'
import { Aluno, FilaItem, HistoricoUso } from '../lib/supabase'
import { supabase } from '../lib/supabase'
import { Clock, Users, LogOut, Play, StopCircle, History, ArrowLeft } from 'lucide-react'

interface InterfaceAlunoProps {
  aluno: Aluno & { turma_nome?: string }
  onVoltar: () => void
}

export default function InterfaceAluno({ aluno, onVoltar }: InterfaceAlunoProps) {
  const [statusFila, setStatusFila] = useState<FilaItem | null>(null)
  const [posicaoFila, setPosicaoFila] = useState(0)
  const [historico, setHistorico] = useState<HistoricoUso[]>([])
  const [loading, setLoading] = useState(false)
  const [mostrarHistorico, setMostrarHistorico] = useState(false)

  useEffect(() => {
    carregarStatus()
    carregarHistorico()

    // Subscrever a mudanças na fila
    const subscription = supabase
      .channel('fila-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'fila' },
        () => {
          carregarStatus()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [aluno.id])

  const carregarStatus = async () => {
    const status = await FilaService.buscarStatusAluno(aluno.id)
    setStatusFila(status)

    if (status) {
      // Calcular posição real na fila
      const fila = await FilaService.buscarFilaComAlunos()
      const index = fila.findIndex(item => item.id === status.id)
      setPosicaoFila(index + 1)
    }
  }

  const carregarHistorico = async () => {
    const hist = await FilaService.buscarHistoricoAluno(aluno.id)
    setHistorico(hist)
  }

  const entrarNaFila = async () => {
    setLoading(true)
    try {
      const tipo = aluno.is_pcd ? 'pcd' : 'normal'
      await FilaService.entrarNaFila(aluno.id, tipo)
      await carregarStatus()
    } catch (error: any) {
      alert(error.message || 'Erro ao entrar na fila')
    }
    setLoading(false)
  }

  const sairDaFila = async () => {
    setLoading(true)
    try {
      await FilaService.sairDaFila(aluno.id)
      await carregarStatus()
    } catch (error) {
      alert('Erro ao sair da fila')
    }
    setLoading(false)
  }

  const comecarUsar = async () => {
    setLoading(true)
    try {
      await FilaService.comecarUsar(aluno.id)
      await carregarStatus()
    } catch (error) {
      alert('Erro ao começar a usar')
    }
    setLoading(false)
  }

  const terminarUsar = async () => {
    setLoading(true)
    try {
      await FilaService.terminarUsar(aluno.id)
      await carregarStatus()
      await carregarHistorico()
    } catch (error) {
      alert('Erro ao terminar uso')
    }
    setLoading(false)
  }

  const formatarTempo = (segundos: number) => {
    const mins = Math.floor(segundos / 60)
    const secs = segundos % 60
    return `${mins}m ${secs}s`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <button
            onClick={onVoltar}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-4"
          >
            <ArrowLeft size={20} />
            Voltar
          </button>

          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold ${
              aluno.is_pcd ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
            }`}>
              {aluno.nome.charAt(0)}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{aluno.nome}</h2>
              <p className="text-gray-600">{aluno.turma_nome}</p>
              {aluno.is_pcd && (
                <span className="inline-block mt-1 text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                  Prioridade PCD
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Status da Fila */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Status Atual</h3>

          {!statusFila ? (
            <div className="text-center py-8">
              <Users className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600 mb-6">Você não está na fila</p>
              <button
                onClick={entrarNaFila}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? 'Entrando...' : 'Entrar na Fila'}
              </button>
            </div>
          ) : statusFila.status === 'aguardando' ? (
            <div className="text-center py-8">
              <Clock className="mx-auto text-blue-600 mb-4" size={48} />
              <p className="text-gray-600 mb-2">Sua posição na fila</p>
              <p className="text-5xl font-bold text-blue-600 mb-6">{posicaoFila}</p>
              <p className="text-sm text-gray-500 mb-6">
                Aguarde ser chamado. Você será notificado quando chegar sua vez.
              </p>
              <button
                onClick={sairDaFila}
                disabled={loading}
                className="flex items-center gap-2 mx-auto bg-red-100 text-red-600 hover:bg-red-200 px-6 py-2 rounded-xl font-semibold transition-colors"
              >
                <LogOut size={20} />
                Sair da Fila
              </button>
            </div>
          ) : statusFila.status === 'notificado' ? (
            <div className="text-center py-8">
              <div className="bg-green-100 rounded-full w-24 h-24 mx-auto mb-4 flex items-center justify-center">
                <Play className="text-green-600" size={48} />
              </div>
              <p className="text-2xl font-bold text-green-600 mb-2">É a sua vez!</p>
              <p className="text-gray-600 mb-6">O banheiro está livre. Clique abaixo para começar a usar.</p>
              <button
                onClick={comecarUsar}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl font-semibold transition-colors mb-4 disabled:opacity-50"
              >
                {loading ? 'Processando...' : 'Começar a Usar'}
              </button>
              <button
                onClick={sairDaFila}
                disabled={loading}
                className="block mx-auto text-red-600 hover:text-red-700 text-sm"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="bg-blue-100 rounded-full w-24 h-24 mx-auto mb-4 flex items-center justify-center animate-pulse">
                <StopCircle className="text-blue-600" size={48} />
              </div>
              <p className="text-2xl font-bold text-blue-600 mb-2">Usando o banheiro</p>
              <p className="text-gray-600 mb-6">Quando terminar, clique no botão abaixo.</p>
              <button
                onClick={terminarUsar}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? 'Finalizando...' : 'Terminei de Usar'}
              </button>
            </div>
          )}
        </div>

        {/* Histórico */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <button
            onClick={() => setMostrarHistorico(!mostrarHistorico)}
            className="flex items-center gap-2 text-gray-800 font-bold mb-4 hover:text-blue-600"
          >
            <History size={20} />
            Meu Histórico ({historico.length} usos)
          </button>

          {mostrarHistorico && (
            <div className="space-y-3">
              {historico.length === 0 ? (
                <p className="text-gray-500 text-center py-4">Nenhum uso registrado ainda</p>
              ) : (
                historico.map((item) => (
                  <div key={item.id} className="bg-gray-50 p-4 rounded-xl">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-semibold text-gray-700">
                        {new Date(item.entered_queue_at).toLocaleDateString('pt-BR')} - {new Date(item.entered_queue_at).toLocaleTimeString('pt-BR')}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        item.tipo === 'pcd' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {item.tipo === 'pcd' ? 'PCD' : 'Normal'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Tempo na fila:</span> {formatarTempo(item.tempo_na_fila || 0)}
                      </div>
                      <div>
                        <span className="font-medium">Tempo de uso:</span> {formatarTempo(item.tempo_de_uso || 0)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
