import { useState, useEffect } from 'react'
import { FilaService } from '../lib/filaService'
import { FilaItemComAluno } from '../lib/supabase'
import { supabase } from '../lib/supabase'
import { BarChart3, Users, Clock, TrendingUp, RefreshCw } from 'lucide-react'

export default function DashboardAdmin() {
  const [fila, setFila] = useState<FilaItemComAluno[]>([])
  const [estatisticas, setEstatisticas] = useState({
    totalUsos: 0,
    tempoMedioFila: 0,
    tempoMedioUso: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarDados()

    // Subscrever a mudanças em tempo real
    const subscription = supabase
      .channel('fila-admin')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'fila' },
        () => {
          carregarDados()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const carregarDados = async () => {
    setLoading(true)
    const filaData = await FilaService.buscarFilaComAlunos()
    setFila(filaData)
    
    const stats = await FilaService.buscarEstatisticas()
    setEstatisticas(stats)
    
    setLoading(false)
  }

  const formatarTempo = (segundos: number) => {
    const mins = Math.floor(segundos / 60)
    const secs = segundos % 60
    return `${mins}m ${secs}s`
  }

  const filaPCD = fila.filter(item => item.tipo === 'pcd')
  const filaNormal = fila.filter(item => item.tipo === 'normal')
  const aguardando = fila.filter(item => item.status === 'aguardando').length
  const notificados = fila.filter(item => item.status === 'notificado').length
  const usando = fila.filter(item => item.status === 'usando').length

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'aguardando':
        return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700">Aguardando</span>
      case 'notificado':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">Notificado</span>
      case 'usando':
        return <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700">Usando</span>
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                Dashboard Administrativo
              </h1>
              <p className="text-gray-600">
                Escola José Maria Matosinho - Sistema de Fila de Banheiros
              </p>
            </div>
            <button
              onClick={carregarDados}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-semibold transition-colors"
            >
              <RefreshCw size={20} />
              Atualizar
            </button>
          </div>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-600 font-semibold">Total na Fila</h3>
              <Users className="text-blue-600" size={24} />
            </div>
            <p className="text-4xl font-bold text-gray-800">{fila.length}</p>
            <p className="text-sm text-gray-500 mt-1">
              {filaPCD.length} PCD + {filaNormal.length} Normal
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-600 font-semibold">Usando Agora</h3>
              <Clock className="text-green-600" size={24} />
            </div>
            <p className="text-4xl font-bold text-gray-800">{usando}</p>
            <p className="text-sm text-gray-500 mt-1">
              {notificados} notificado(s)
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-600 font-semibold">Total de Usos</h3>
              <BarChart3 className="text-purple-600" size={24} />
            </div>
            <p className="text-4xl font-bold text-gray-800">{estatisticas.totalUsos}</p>
            <p className="text-sm text-gray-500 mt-1">Histórico completo</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-600 font-semibold">Tempo Médio</h3>
              <TrendingUp className="text-orange-600" size={24} />
            </div>
            <p className="text-4xl font-bold text-gray-800">
              {Math.floor(estatisticas.tempoMedioFila / 60)}min
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Espera na fila
            </p>
          </div>
        </div>

        {/* Fila PCD */}
        {filaPCD.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              Fila Prioritária PCD
              <span className="text-lg font-normal text-purple-600">({filaPCD.length})</span>
            </h2>
            <div className="space-y-3">
              {filaPCD.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 bg-purple-50 border border-purple-200 rounded-xl"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{item.aluno_nome}</p>
                      <p className="text-sm text-gray-600">{item.aluno_turma}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(item.status)}
                    {item.created_at && (
                      <span className="text-sm text-gray-500">
                        {new Date(item.created_at).toLocaleTimeString('pt-BR')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fila Normal */}
        {filaNormal.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              Fila Normal
              <span className="text-lg font-normal text-blue-600">({filaNormal.length})</span>
            </h2>
            <div className="space-y-3">
              {filaNormal.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-xl"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{item.aluno_nome}</p>
                      <p className="text-sm text-gray-600">{item.aluno_turma}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(item.status)}
                    {item.created_at && (
                      <span className="text-sm text-gray-500">
                        {new Date(item.created_at).toLocaleTimeString('pt-BR')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {fila.length === 0 && !loading && (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <Users className="mx-auto text-gray-400 mb-4" size={64} />
            <p className="text-xl text-gray-600">Nenhum aluno na fila no momento</p>
          </div>
        )}
      </div>
    </div>
  )
}
