import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://elfhodqfcicuybxhlxrz.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsZmhvZHFmY2ljdXlieGhseHJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNzY4ODMsImV4cCI6MjA3NzY1Mjg4M30.nN7pN4YqZCdbsusdyQ3EmozorAiDo1ROCYAuwsYE_7U'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface Turma {
  id: string
  nome: string
  created_at: string
}

export interface Aluno {
  id: string
  nome: string
  turma_id: string
  is_pcd: boolean
  created_at: string
}

export interface FilaItem {
  id: string
  aluno_id: string
  tipo: 'normal' | 'pcd'
  status: 'aguardando' | 'notificado' | 'usando'
  posicao: number
  created_at: string
  notified_at?: string
  started_at?: string
}

export interface HistoricoUso {
  id: string
  aluno_id: string
  tipo: 'normal' | 'pcd'
  entered_queue_at: string
  started_at?: string
  finished_at?: string
  tempo_na_fila?: number
  tempo_de_uso?: number
  created_at: string
}

export interface FilaItemComAluno extends FilaItem {
  aluno_nome?: string
  aluno_turma?: string
}
