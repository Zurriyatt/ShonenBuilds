    export function NameParser(nameStr: string):string {
        //so now I was interested in implementing my learned DSA knowledge and one hting which triggered it is, white spaces must be removed but only if they are greater than one.
        //very first appraoch I can think of is consecutive string removal, well if conesecutive count > 1 I want you to remove or form a new ans array its will take O(N) ans space but constraints are ignoreable in our system for now name wont exceed length of 15 or maybe 20s, so its a very easy problem.
        
        if (nameStr.startsWith("#")) {
            nameStr = nameStr.slice(1);
        }
        let notFinalized = "";
        let cons = 0;
        let isStart = true;
        let name = "";
        for (let i = 0; i < nameStr.length; i++) {
            let condition = nameStr[i] === " ";
            if (isStart && condition) continue;
            if (condition) {
                cons++;
            } else {
                isStart && (isStart = false);
                cons = 0;
            }
            cons <= 1 && (notFinalized += nameStr[i]); //it wont be pushed;
        }
        if (notFinalized.length > 1 &&notFinalized[notFinalized.length - 1] == " " ) {
            for (let i = 0; i < notFinalized.length - 1; i++) {
                name += notFinalized[i];
            }
        } else {
            name = notFinalized;
        }
        return name;
    }

    export function atoi(s:string): number {
        let ans:number = 0; 
        
        if(typeof(s) != typeof("dlskjfdjkfs"))return 0;

        if(s.length == 0 )return ans;
            
        let i = 0;
        while(i < s.length) {
            if(s[i] == ' ')i++;
            else break;
        }

        let sign = s[i];

        if(sign  == '-' || sign == '+')i++;
        while(i < s.length) {
            let num = s.charCodeAt(i) - '0'.charCodeAt(0);
            if(num >= 0 && num<= 9){
                ans*=10;
                ans+=num;
            }else break
            i++;
        }
        if(sign === '-'){
            ans = -ans;
        }
        if(ans === -0 || ans === 0)return 0;
        return ans;
    }
