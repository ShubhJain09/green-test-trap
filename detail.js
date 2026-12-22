function explain([k,d,ms,v]){
 if(k==='apply_patch')return 'Tool replied “'+d+'”. '+(v?'The file changed.':'The file stayed byte-for-byte identical.')
 if(k==='verify'&&v&&v.every(x=>x!=null))return 'Original returned '+v[0]+'. Candidate returned '+v[1]+'. '+(v[0]===v[1]?'No change on this input.':'The outputs differ.')
 if(k==='chat')return d+' tokens'
 if(k==='submit_solution')return d+'.'
 return d||({read_file:'The agent read the working file.',verify:'No comparison values available.'}[k]||'No recorded reply.')
}
