import { supabase, FilaItem, FilaItemComAluno, Aluno, Turma } from './supabase'

export class FilaService {
  // Entrar na fila
  static async entrarNaFila(alunoId: string, tipo: 'normal' | 'pcd') {
    try {
      // Verificar se já está na fila
      const { data: existing } = await supabase
        .from('fila')
        .select('*')
        .eq('aluno_id', alunoId)
        .maybeSingle()

      if (existing) {
        throw new Error('Você já está na fila!')
      }

      // Calcular próxima posição
      const { data: filaAtual } = await supabase
        .from('fila')
        .select('posicao')
        .eq('tipo', tipo)
        .order('posicao', { ascending: false })
        .limit(1)

      const proximaPosicao = filaAtual && filaAtual.length > 0 
        ? filaAtual[0].posicao + 1 
        : 1

      // Inserir na fila
      const { data, error } = await supabase
        .from('fila')
        .insert({
          aluno_id: alunoId,
          tipo,
          status: 'aguardando',
          posicao: proximaPosicao
        })
        .select()
        .maybeSingle()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao entrar na fila:', error)
      throw error
    }
  }

  // Sair da fila
  static async sairDaFila(alunoId: string) {
    try {
      const { error } = await supabase
        .from('fila')
        .delete()
        .eq('aluno_id', alunoId)

      if (error) throw error

      // Reorganizar posições
      await this.reorganizarFila()
    } catch (error) {
      console.error('Erro ao sair da fila:', error)
      throw error
    }
  }

  // Começar a usar o banheiro
  static async comecarUsar(alunoId: string) {
    try {
      const { error } = await supabase
        .from('fila')
        .update({
          status: 'usando',
          started_at: new Date().toISOString()
        })
        .eq('aluno_id', alunoId)

      if (error) throw error

      // Notificar próximo da fila
      await this.notificarProximo()
    } catch (error) {
      console.error('Erro ao começar usar:', error)
      throw error
    }
  }

  // Terminar de usar o banheiro
  static async terminarUsar(alunoId: string) {
    try {
      // Buscar informações da fila
      const { data: filaItem } = await supabase
        .from('fila')
        .select('*')
        .eq('aluno_id', alunoId)
        .maybeSingle()

      if (!filaItem) return

      // Calcular tempos
      const enteredQueue = new Date(filaItem.created_at)
      const started = filaItem.started_at ? new Date(filaItem.started_at) : new Date()
      const finished = new Date()

      const tempoNaFila = Math.floor((started.getTime() - enteredQueue.getTime()) / 1000)
      const tempoDeUso = Math.floor((finished.getTime() - started.getTime()) / 1000)

      // Registrar no histórico
      await supabase
        .from('historico_uso')
        .insert({
          aluno_id: alunoId,
          tipo: filaItem.tipo,
          entered_queue_at: filaItem.created_at,
          started_at: filaItem.started_at,
          finished_at: finished.toISOString(),
          tempo_na_fila: tempoNaFila,
          tempo_de_uso: tempoDeUso
        })

      // Remover da fila
      await this.sairDaFila(alunoId)
    } catch (error) {
      console.error('Erro ao terminar uso:', error)
      throw error
    }
  }

  // Notificar próximo da fila
  static async notificarProximo() {
    try {
      // Verificar quantos estão usando
      const { data: usando } = await supabase
        .from('fila')
        .select('*')
        .eq('status', 'usando')

      const vagasDisponiveis = 2 - (usando?.length || 0)

      if (vagasDisponiveis <= 0) return

      // Buscar próximos (prioridade PCD)
      const { data: filaPCD } = await supabase
        .from('fila')
        .select('*')
        .eq('tipo', 'pcd')
        .eq('status', 'aguardando')
        .order('posicao', { ascending: true })
        .limit(vagasDisponiveis)

      const notificadosPCD = filaPCD?.length || 0
      const vagasRestantes = vagasDisponiveis - notificadosPCD

      // Notificar PCDs
      if (filaPCD && filaPCD.length > 0) {
        for (const item of filaPCD) {
          await supabase
            .from('fila')
            .update({
              status: 'notificado',
              notified_at: new Date().toISOString()
            })
            .eq('id', item.id)
        }
      }

      // Buscar da fila normal se ainda houver vagas
      if (vagasRestantes > 0) {
        const { data: filaNormal } = await supabase
          .from('fila')
          .select('*')
          .eq('tipo', 'normal')
          .eq('status', 'aguardando')
          .order('posicao', { ascending: true })
          .limit(vagasRestantes)

        if (filaNormal && filaNormal.length > 0) {
          for (const item of filaNormal) {
            await supabase
              .from('fila')
              .update({
                status: 'notificado',
                notified_at: new Date().toISOString()
              })
              .eq('id', item.id)
          }
        }
      }
    } catch (error) {
      console.error('Erro ao notificar próximo:', error)
    }
  }

  // Reorganizar fila após remoção
  static async reorganizarFila() {
    try {
      // Reorganizar fila PCD
      const { data: filaPCD } = await supabase
        .from('fila')
        .select('*')
        .eq('tipo', 'pcd')
        .order('posicao', { ascending: true })

      if (filaPCD) {
        for (let i = 0; i < filaPCD.length; i++) {
          await supabase
            .from('fila')
            .update({ posicao: i + 1 })
            .eq('id', filaPCD[i].id)
        }
      }

      // Reorganizar fila normal
      const { data: filaNormal } = await supabase
        .from('fila')
        .select('*')
        .eq('tipo', 'normal')
        .order('posicao', { ascending: true })

      if (filaNormal) {
        for (let i = 0; i < filaNormal.length; i++) {
          await supabase
            .from('fila')
            .update({ posicao: i + 1 })
            .eq('id', filaNormal[i].id)
        }
      }

      // Notificar próximo
      await this.notificarProximo()
    } catch (error) {
      console.error('Erro ao reorganizar fila:', error)
    }
  }

  // Buscar fila com informações dos alunos
  static async buscarFilaComAlunos(): Promise<FilaItemComAluno[]> {
    try {
      const { data: fila, error } = await supabase
        .from('fila')
        .select('*')
        .order('tipo', { ascending: false }) // PCD primeiro
        .order('posicao', { ascending: true })

      if (error) throw error
      if (!fila) return []

      // Buscar informações dos alunos manualmente
      const alunoIds = fila.map(item => item.aluno_id)
      const { data: alunos } = await supabase
        .from('alunos')
        .select('*')
        .in('id', alunoIds)

      if (!alunos) return fila

      // Buscar turmas
      const turmaIds = alunos.map(a => a.turma_id)
      const { data: turmas } = await supabase
        .from('turmas')
        .select('*')
        .in('id', turmaIds)

      // Combinar dados
      return fila.map(item => {
        const aluno = alunos.find(a => a.id === item.aluno_id)
        const turma = turmas?.find(t => t.id === aluno?.turma_id)
        
        return {
          ...item,
          aluno_nome: aluno?.nome,
          aluno_turma: turma?.nome
        }
      })
    } catch (error) {
      console.error('Erro ao buscar fila:', error)
      return []
    }
  }

  // Buscar status de um aluno na fila
  static async buscarStatusAluno(alunoId: string) {
    try {
      const { data, error } = await supabase
        .from('fila')
        .select('*')
        .eq('aluno_id', alunoId)
        .maybeSingle()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao buscar status:', error)
      return null
    }
  }

  // Buscar todos os alunos
  static async buscarAlunos(): Promise<Array<Aluno & { turma_nome?: string }>> {
    try {
      const { data: alunos, error } = await supabase
        .from('alunos')
        .select('*')
        .order('nome', { ascending: true })

      if (error) throw error
      if (!alunos) return []

      // Buscar turmas
      const turmaIds = [...new Set(alunos.map(a => a.turma_id))]
      const { data: turmas } = await supabase
        .from('turmas')
        .select('*')
        .in('id', turmaIds)

      return alunos.map(aluno => ({
        ...aluno,
        turma_nome: turmas?.find(t => t.id === aluno.turma_id)?.nome
      }))
    } catch (error) {
      console.error('Erro ao buscar alunos:', error)
      return []
    }
  }

  // Buscar histórico de um aluno
  static async buscarHistoricoAluno(alunoId: string) {
    try {
      const { data, error } = await supabase
        .from('historico_uso')
        .select('*')
        .eq('aluno_id', alunoId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao buscar histórico:', error)
      return []
    }
  }

  // Buscar estatísticas gerais
  static async buscarEstatisticas() {
    try {
      const { data: historico } = await supabase
        .from('historico_uso')
        .select('*')

      const totalUsos = historico?.length || 0
      const tempoMedioFila = historico?.reduce((acc, h) => acc + (h.tempo_na_fila || 0), 0) / totalUsos || 0
      const tempoMedioUso = historico?.reduce((acc, h) => acc + (h.tempo_de_uso || 0), 0) / totalUsos || 0

      return {
        totalUsos,
        tempoMedioFila: Math.round(tempoMedioFila),
        tempoMedioUso: Math.round(tempoMedioUso)
      }
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
      return {
        totalUsos: 0,
        tempoMedioFila: 0,
        tempoMedioUso: 0
      }
    }
  }
}
