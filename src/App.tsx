import { useState } from 'react'
import SelecionarAluno from './components/SelecionarAluno'
import InterfaceAluno from './components/InterfaceAluno'
import DashboardAdmin from './components/DashboardAdmin'
import { Aluno } from './lib/supabase'
import { UserCircle, LayoutDashboard } from 'lucide-react'

type ModoApp = 'menu' | 'selecionar-aluno' | 'interface-aluno' | 'dashboard'

function App() {
  const [modo, setModo] = useState<ModoApp>('menu')
  const [alunoSelecionado, setAlunoSelecionado] = useState<(Aluno & { turma_nome?: string }) | null>(null)

  const handleAlunoSelecionado = (aluno: Aluno & { turma_nome?: string }) => {
    setAlunoSelecionado(aluno)
    setModo('interface-aluno')
  }

  const voltarMenu = () => {
    setAlunoSelecionado(null)
    setModo('menu')
  }

  const voltarSelecao = () => {
    setAlunoSelecionado(null)
    setModo('selecionar-aluno')
  }

  if (modo === 'menu') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2 text-center">
              Sistema de Fila de Banheiros
            </h1>
            <p className="text-gray-600 text-center mb-8">
              Escola José Maria Matosinho
            </p>

            <div className="space-y-4">
              <button
                onClick={() => setModo('selecionar-aluno')}
                className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-xl font-semibold transition-colors"
              >
                <UserCircle size={24} />
                Acessar como Aluno
              </button>

              <button
                onClick={() => setModo('dashboard')}
                className="w-full flex items-center justify-center gap-3 bg-slate-600 hover:bg-slate-700 text-white p-4 rounded-xl font-semibold transition-colors"
              >
                <LayoutDashboard size={24} />
                Dashboard Administrativo
              </button>
            </div>

            <div className="mt-8 p-4 bg-blue-50 rounded-xl">
              <p className="text-sm text-gray-700">
                <strong>Alunos:</strong> Entrem na fila e acompanhem sua posição em tempo real.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                <strong>Administração:</strong> Monitore a fila e visualize estatísticas de uso.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (modo === 'selecionar-aluno') {
    return <SelecionarAluno onAlunoSelecionado={handleAlunoSelecionado} />
  }

  if (modo === 'interface-aluno' && alunoSelecionado) {
    return <InterfaceAluno aluno={alunoSelecionado} onVoltar={voltarSelecao} />
  }

  if (modo === 'dashboard') {
    return (
      <div>
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="max-w-7xl mx-auto">
            <button
              onClick={voltarMenu}
              className="text-gray-600 hover:text-gray-800 font-semibold"
            >
              ← Voltar ao Menu
            </button>
          </div>
        </div>
        <DashboardAdmin />
      </div>
    )
  }

  return null
}

export default App
