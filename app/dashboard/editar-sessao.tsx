"use client";

import { useActionState, useEffect, useState } from "react";
import { editarSessaoAction, type EstadoEdicao } from "./actions";

type Props = {
    sessao: {
        id: string;
        disciplina: string;
        assunto: string | null;
        oQueAprendi: string | null;
        dataEstudo: string;
        minutos: number;
    };
    hoje: string;
    minimaData: string;
};

export default function EditarSessao({ sessao, hoje, minimaData }: Props) {
    const [ aberto, setAberto] = useState(false);

    const [estado, acao, pendente] = useActionState<EstadoEdicao, FormData>(
        editarSessaoAction,
        {},
    );

    useEffect(() => {
        if (estado.resultado) setAberto(false);
        }, [estado.resultado]);           

    if (!aberto) {
        return (
            <button type="button" className="botao-link" onClick={() => setAberto(true)}>
                Editar
            </button>
        );
    }

    return (
        <form action ={acao} className="formulario">
            <input type="hidden" name="sessaoId" value={sessao.id} />

            <label className="campo">
                Disciplina
                <input name="disciplina" defaultValue={sessao.disciplina} required maxLength={60} />
            </label>

            <label className="campo">
                Assunto
                <input name="assunto" defaultValue={sessao.assunto ?? ""} maxLength={120}/>
            </label>

            <div className="linha-dupla">
                <label className="campo">
                    Minutos
                    <input
                        name="minutos"
                        type="number"
                        min={5}
                        max={240}
                        step={1}
                        defaultValue={sessao.minutos}
                        required
                    />
                </label>

                <label className="campo">
                    Data
                    <input
                        name="dataEstudo"
                        type="date"
                        defaultValue={sessao.dataEstudo}
                        min={sessao.dataEstudo < minimaData ? sessao.dataEstudo : minimaData}
                        max={hoje}
                        required
                    />  
                </label>                   
            </div>

            <label className="campo">
                 O que aprendi 
                <textarea
                    name="oQueAprendi"
                    rows={3}
                    maxLength={1000}
                    defaultValue={sessao.oQueAprendi ?? ""}
                />
            </label>   
            {estado.erro && <p className="erro">{estado.erro}</p>}

            <div className="linha-dupla">
            <button className="botao" disabled={pendente}>
                {pendente ? "Salvando..." : "Salvar"}
            </button>
            <button type="button" className="botao botao-sec" onClick={() => setAberto(false)}>
                Cancelar 
            </button>
            </div> 
        </form>
    );
}
