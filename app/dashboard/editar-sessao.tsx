"use client";

import { useState } from "react";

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
    const [ aberto, sertAberto] = useState(false);

    if (!aberto) {
        return (
            <button type="button" className="botao-link" onClick={() => setAberto(true)}>
                Editar
            </button>
        );
    }

    return (
        <div>
            <p>O formulario de edicao vem aqui.</p>
            <button type="button" className="botao-link" onClick={() => setAberto(false)}>
                Cancelar
            </button>
        </div>
    );
}
