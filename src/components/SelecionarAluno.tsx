import { useState, useEffect } from 'react'
import { FilaService } from '../lib/filaService'
import { Aluno } from '../lib/supabase'
import { Search, User } from 'lucide-react'

interface SelecionarAlunoProps {
  onAlunoSelecionado: (aluno: Aluno & { turma_nome?: string }) => void
}

export default function SelecionarAluno({ onAlunoSelecionado }: SelecionarAlunoProps) {
  const [alunos, setAlunos] = useState<Array<Aluno & { turma_nome?: string }>>([])
  const [busca, setBusca] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarAlunos()
  }, [])

  const carregarAlunos = async () => {
    setLoading(true)
    const data = await FilaService.buscarAlunos()
    setAlunos(data)
    setLoading(false)
  }

  const alunosFiltrados = alunos.filter(aluno => 
    aluno.nome.toLowerCase().includes(busca.toLowerCase()) ||
    aluno.turma_nome?.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2 text-center">
            Sistema de Fila de Banheiros
          </h1>
          <p className="text-gray-600 text-center mb-6">
            Escola José Maria Matosinho
          </p>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar aluno ou turma..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-500">Carregando alunos...</div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {alunosFiltrados.map(aluno => (
                <button
                  key={aluno.id}
                  onClick={() => onAlunoSelecionado(aluno)}
                  className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50 rounded-xl transition-colors border border-transparent hover:border-blue-200"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      aluno.is_pcd ? 'bg-purple-100' : 'bg-blue-100'
                    }`}>
                      <User className={aluno.is_pcd ? 'text-purple-600' : 'text-blue-600'} size={20} />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-gray-800 flex items-center gap-2">
                        {aluno.nome}
                        {aluno.is_pcd && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                            PCD
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">{aluno.turma_nome}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
